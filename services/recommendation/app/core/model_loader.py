import os
import logging
import joblib
import numpy as np

log = logging.getLogger("nara.recommendation.model_loader")


# ── Ensemble weights, derived from your real eval metrics ──────────────────
# Update these once you retrain with more real interaction data.
# The weights here match the numbers in the docstring above.
RANKER_WEIGHTS = {
    "lgbm":     0.60,
    "logistic": 0.30,
    "xgboost":  0.10,
}

HEALTH_WEIGHTS = {
    "xgb": 0.65,
    "rf":  0.35,
}

OCCASION_WEIGHTS = {
    "xgb": 0.60,
    "rf":  0.25,
    "dt":  0.15,
}

REORDER_WEIGHTS = {
    "rf":       0.75,
    "logistic": 0.25,
}

COLD_START_WEIGHTS = {
    "knn": 1.0,
}


def _load_sklearn(path: str):
    """Load a joblib sklearn model, handling both raw model and payload dict."""
    payload = joblib.load(path)
    if isinstance(payload, dict):
        return payload.get("model", payload)
    return payload


def _load_sklearn_with_meta(path: str):
    """
    Load a joblib sklearn model AND its saved metadata (feature_cols,
    classes, etc). Needed for reorder/cold-start where the exact
    training-time feature order is only recoverable from metadata["features"]
    — hardcoding a shared order per family was the bug that scrambled
    reorder_boost() and the cold-start vector.
    """
    payload = joblib.load(path)
    if isinstance(payload, dict) and "model" in payload:
        return payload["model"], payload.get("metadata", {}) or {}
    return payload, {}


def _ordered_vector(raw: dict, feature_names: list) -> np.ndarray:
    """
    Build a feature vector in the EXACT order a model's own saved
    feature_cols/metadata specifies, pulling values from a name-keyed
    dict rather than a hardcoded positional list. Missing names default
    to 0.0 (matches training-side .fillna(0)).
    """
    return np.array([[float(raw.get(name, 0.0) or 0.0) for name in feature_names]],
                     dtype=np.float32)


class EnsembleModelStore:
    """
    Loads every saved variant per model family.
    Exposes ensemble_*_score() methods that combine all loaded variants
    using real metric-derived weights instead of picking one winner.
    """

    def __init__(self):
        # Per-family dicts: {variant_name: model_object}
        self.rankers      = {}
        self.health_scorers = {}
        self.occasion_models = {}
        self.reorder_models  = {}
        self.cold_start_models = {}
        self.loaded = False

    def load_all(self, models_dir: str):
        log.info(f"Loading all model variants from {models_dir}")
        self._load_rankers(models_dir)
        self._load_health_scorers(models_dir)
        self._load_occasion_models(models_dir)
        self._load_reorder_models(models_dir)
        self._load_cold_start_models(models_dir)
        self.loaded = True
        log.info(f"Ensemble loader ready — rankers:{list(self.rankers)}, "
                 f"health:{list(self.health_scorers)}, "
                 f"occasion:{list(self.occasion_models)}, "
                 f"reorder:{list(self.reorder_models)}, "
                 f"cold_start:{list(self.cold_start_models)}")

    # ── Loaders ──────────────────────────────────────────────────────────

    def _load_rankers(self, d: str):
        # LightGBM (skip if LOW_MEMORY=true to keep RAM <150MB on 512MB Render)
        if os.environ.get("LOW_MEMORY", "false").lower() != "true":
            try:
                import lightgbm as lgb
                p = os.path.join(d, "ranker_lgbm.txt")
                if os.path.exists(p):
                    self.rankers["lgbm"] = lgb.Booster(model_file=p)
                    log.info("  ranker/lgbm loaded")
            except Exception as e:
                log.warning(f"  ranker/lgbm failed: {e}")

        # Logistic (lightweight, always load if present)
        try:
            p = os.path.join(d, "ranker_logistic.joblib")
            if os.path.exists(p):
                self.rankers["logistic"] = _load_sklearn(p)
                log.info("  ranker/logistic loaded")
        except Exception as e:
            log.warning(f"  ranker/logistic failed: {e}")

        if not self.rankers:
            log.warning("  No ranker models loaded — will use rule-based fallback")

    def _load_health_scorers(self, d: str):
        # Heavy RF/XGB health models skipped by default for 512MB Render compatibility;
        # ranker.py falls back to deterministic rule_health_score() when empty.
        if os.environ.get("LOAD_HEAVY_MODELS", "false").lower() != "true":
            log.info("  health/*: skipped heavy models (using rule_health_score)")
            return
        try:
            p = os.path.join(d, "health_rf.joblib")
            if os.path.exists(p):
                self.health_scorers["rf"] = _load_sklearn(p)
                log.info("  health/rf loaded")
        except Exception as e:
            log.warning(f"  health/rf failed: {e}")

    def _load_occasion_models(self, d: str):
        if os.environ.get("LOAD_HEAVY_MODELS", "false").lower() == "true":
            try:
                p = os.path.join(d, "occasion_rf.joblib")
                if os.path.exists(p):
                    self.occasion_models["rf"] = _load_sklearn(p)
                    log.info("  occasion/rf loaded")
            except Exception as e:
                log.warning(f"  occasion/rf failed: {e}")

        try:
            p = os.path.join(d, "occasion_dt.joblib")
            if os.path.exists(p):
                self.occasion_models["dt"] = _load_sklearn(p)
                log.info("  occasion/dt loaded")
        except Exception as e:
            log.warning(f"  occasion/dt failed: {e}")

    def _load_reorder_models(self, d: str):
        if os.environ.get("LOAD_HEAVY_MODELS", "false").lower() == "true":
            try:
                p = os.path.join(d, "reorder_rf.joblib")
                if os.path.exists(p):
                    model, meta = _load_sklearn_with_meta(p)
                    self.reorder_models["rf"] = {"model": model, "features": meta.get("features", [])}
                    log.info(f"  reorder/rf loaded ({len(meta.get('features', []))} features)")
            except Exception as e:
                log.warning(f"  reorder/rf failed: {e}")

        try:
            p = os.path.join(d, "reorder_logistic.joblib")
            if os.path.exists(p):
                model, meta = _load_sklearn_with_meta(p)
                self.reorder_models["logistic"] = {"model": model, "features": meta.get("features", [])}
                log.info(f"  reorder/logistic loaded ({len(meta.get('features', []))} features)")
        except Exception as e:
            log.warning(f"  reorder/logistic failed: {e}")

    def _load_cold_start_models(self, d: str):
        # Same issue as reorder: cold_start_knn.joblib carries
        # metadata["features"] (exact training order) and metadata["classes"]
        # (the real fitted class list) — load both instead of discarding
        # metadata like the old _load_sklearn() did.
        try:
            p = os.path.join(d, "cold_start_knn.joblib")
            if os.path.exists(p):
                model, meta = _load_sklearn_with_meta(p)
                self.cold_start_models["knn"] = {
                    "model": model,
                    "features": meta.get("features", []),
                    "classes": meta.get("classes") or list(getattr(model, "classes_", [])),
                }
                log.info(f"  cold_start/knn loaded ({len(meta.get('features', []))} features)")
        except Exception as e:
            log.warning(f"  cold_start/knn failed: {e}")

        # mlp and wide_deep: intentionally not loaded. Both require torch,
        # which alone costs 300-500MB+ RAM at runtime — see the MEMORY
        # NOTE in this file's module docstring. knn alone still gives
        # real cold-start coverage (F1=0.746). Revisit if hosting with
        # more RAM becomes available and the accuracy is worth it.
        log.info("  cold_start/mlp: skipped — disabled to avoid torch's memory footprint")
        log.info("  cold_start/wide_deep: skipped — disabled to avoid torch's memory footprint "
                  "(also never had its inference class ported — see prior TODO)")

    # ── Ensemble inference methods ────────────────────────────────────────

    def ensemble_ranker_score(self, features: np.ndarray) -> tuple[float, dict]:
        """
        Combines all loaded ranker variants using NDCG-derived weights.
        Returns (combined_score, per_model_breakdown) — the breakdown is
        logged per-request so you can tune weights from real production data.

        All rankers are trained as 3-class (no_interaction=0, click=1,
        order=2). We use the order-class probability (index 2) as the score.
        """
        scores = {}
        for name, model in self.rankers.items():
            try:
                if name == "lgbm":
                    raw = model.predict(features.reshape(1, -1))
                    scores[name] = float(raw[0][2]) if raw.ndim == 2 else float(raw[0])
                else:
                    probs = model.predict_proba(features.reshape(1, -1))
                    scores[name] = float(probs[0][2]) if probs.shape[1] > 2 else float(probs[0][1])
            except Exception as e:
                log.debug(f"ensemble ranker/{name} failed: {e}")

        if not scores:
            return 0.0, {}

        total_weight = sum(RANKER_WEIGHTS.get(n, 0.1) for n in scores)
        combined = sum(RANKER_WEIGHTS.get(n, 0.1) * s for n, s in scores.items()) / total_weight
        return round(combined, 4), scores

    def ensemble_health_score(self, features: np.ndarray) -> tuple[float, dict]:
        """
        Combines health scorer variants (xgb + rf) using AUC-derived weights.
        Returns (combined_compliance_prob, per_model_breakdown).
        """
        scores = {}
        for name, model in self.health_scorers.items():
            try:
                probs = model.predict_proba(features.reshape(1, -1))
                # class 1 = health-compliant
                scores[name] = float(probs[0][1]) if probs.shape[1] > 1 else float(probs[0][0])
            except Exception as e:
                log.debug(f"ensemble health/{name} failed: {e}")

        if not scores:
            return None, {}

        total_weight = sum(HEALTH_WEIGHTS.get(n, 0.5) for n in scores)
        combined = sum(HEALTH_WEIGHTS.get(n, 0.5) * s for n, s in scores.items()) / total_weight
        return round(combined, 4), scores

    def ensemble_occasion_predict(self, features: np.ndarray) -> tuple[int, dict]:
        """
        Combines occasion classifiers using weighted-vote on class probabilities.
        Returns (predicted_class_index, per_model_class_probs).
        """
        weighted_probs = None
        breakdown = {}
        for name, model in self.occasion_models.items():
            try:
                probs = model.predict_proba(features.reshape(1, -1))[0]
                w = OCCASION_WEIGHTS.get(name, 0.1)
                breakdown[name] = probs.tolist()
                if weighted_probs is None:
                    weighted_probs = w * probs
                else:
                    weighted_probs += w * probs
            except Exception as e:
                log.debug(f"ensemble occasion/{name} failed: {e}")

        if weighted_probs is None:
            return None, {}

        return int(np.argmax(weighted_probs)), breakdown

    def ensemble_reorder_score(self, raw_features: dict) -> tuple[float, dict]:
        """
        Combines reorder models using AUC-derived weights.
        `raw_features` is a name-keyed dict (training column name -> value);
        each model's own saved feature order (self.reorder_models[name]["features"])
        is used to build its vector, so rf and logistic can each have their
        own column order without either being wrong.
        Returns (reorder_probability, per_model_breakdown).
        Caller is responsible for skipping this entirely when no order history
        exists (food_graph.top_dishes empty) — don't call this with zero data.
        """
        scores = {}
        for name, entry in self.reorder_models.items():
            model         = entry["model"]
            feature_names = entry["features"]
            if not feature_names:
                log.debug(f"ensemble reorder/{name} skipped — no saved feature order")
                continue
            try:
                vec = _ordered_vector(raw_features, feature_names)
                probs = model.predict_proba(vec)[0]
                scores[name] = float(probs[1]) if len(probs) > 1 else float(probs[0])
            except Exception as e:
                log.debug(f"ensemble reorder/{name} failed: {e}")

        if not scores:
            return 0.0, {}

        total_weight = sum(REORDER_WEIGHTS.get(n, 0.5) for n in scores)
        combined = sum(REORDER_WEIGHTS.get(n, 0.5) * s for n, s in scores.items()) / total_weight
        return round(combined, 4), scores

    def ensemble_cold_start_predict(self, raw_features: dict) -> tuple[str | None, dict]:
        """
        Cold-start prediction — knn only (mlp and wide_deep removed, see
        module docstring MEMORY NOTE). `raw_features` is a name-keyed dict
        (training column name -> value); the vector is built from knn's
        own saved feature order.
        Returns (predicted_cuisine_NAME, per_model_breakdown).
        """
        weighted_probs = None
        breakdown = {}
        classes = None

        knn_entry = self.cold_start_models.get("knn")
        if isinstance(knn_entry, dict) and knn_entry.get("model") is not None:
            knn = knn_entry["model"]
            feature_names = knn_entry.get("features", [])
            try:
                vec = _ordered_vector(raw_features, feature_names) if feature_names \
                      else np.array([[raw_features.get(k, 0.0) for k in raw_features]], dtype=np.float32)
                probs = knn.predict_proba(vec)[0]
                w = COLD_START_WEIGHTS.get("knn", 1.0)
                breakdown["knn"] = probs.tolist()
                weighted_probs = w * probs
                classes = knn_entry.get("classes") or list(getattr(knn, "classes_", []))
            except Exception as e:
                log.debug(f"cold_start/knn inference failed: {e}")

        if weighted_probs is None or not classes:
            return None, breakdown

        idx = int(np.argmax(weighted_probs))
        predicted_cuisine = classes[idx] if idx < len(classes) else None
        return predicted_cuisine, breakdown

    def status(self) -> dict:
        return {
            "loaded": self.loaded,
            "ranker":      {"variants": list(self.rankers),          "weights": RANKER_WEIGHTS},
            "health":      {"variants": list(self.health_scorers),   "weights": HEALTH_WEIGHTS},
            "occasion":    {"variants": list(self.occasion_models),  "weights": OCCASION_WEIGHTS},
            "reorder":     {"variants": list(self.reorder_models),   "weights": REORDER_WEIGHTS},
            "cold_start":  {"variants": list(self.cold_start_models),"weights": COLD_START_WEIGHTS},
        }


# Singleton — replaces the old ModelStore singleton everywhere it was imported
model_store = EnsembleModelStore()