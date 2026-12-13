"""
Expand nutrition_kb to 400+ dishes with distinct breakfast/lunch/snack/dinner occasion_tags
and re-seed restaurant_menu_items with strict cuisine & veg matching (no random bleed).
"""
import asyncio
import json
import os
import random
import asyncpg

DB_URL = os.environ.get(
    "NEON_DATABASE_URL",
    "postgresql://neondb_owner:npg_VUpS27YXsGKQ@ep-orange-lake-aoafbm87.c-2.ap-southeast-1.aws.neon.tech/neondb?ssl=require",
)

# (dish_name, cuisine_type, is_veg, cal, prot, carbs, fat, fiber, gi, occasion_tags)
NEW_DISHES = [
    # ── SOUTH INDIAN (Breakfast / Lunch / Dinner separated) ──────────
    ("pesarattu", "south_indian", True, 210, 11.0, 29.0, 4.5, 5.2, 38, ["breakfast"]),
    ("ragi dosa", "south_indian", True, 180, 6.0, 31.0, 3.2, 4.8, 44, ["breakfast"]),
    ("set dosa", "south_indian", True, 240, 6.5, 42.0, 4.8, 2.0, 64, ["breakfast"]),
    ("onion uttapam", "south_indian", True, 230, 6.8, 38.0, 5.0, 2.8, 60, ["breakfast"]),
    ("tomato uttapam", "south_indian", True, 215, 6.2, 36.0, 4.5, 2.6, 58, ["breakfast"]),
    ("ven pongal", "south_indian", True, 285, 8.2, 40.0, 9.5, 2.4, 56, ["breakfast"]),
    ("rava idli", "south_indian", True, 195, 5.5, 32.0, 4.8, 1.8, 63, ["breakfast"]),
    ("medu vada", "south_indian", True, 260, 7.5, 26.0, 14.0, 2.5, 54, ["breakfast", "snack"]),
    ("appam with stew", "south_indian", True, 275, 5.8, 44.0, 8.2, 2.2, 62, ["breakfast", "dinner"]),
    ("puttu kadala", "south_indian", True, 310, 11.5, 49.0, 6.8, 6.4, 48, ["breakfast"]),
    ("bisi bele bath", "south_indian", True, 320, 9.5, 50.0, 8.5, 5.0, 54, ["lunch"]),
    ("lemon rice", "south_indian", True, 265, 4.8, 46.0, 6.5, 1.8, 68, ["lunch"]),
    ("tamarind rice", "south_indian", True, 280, 5.0, 48.0, 7.2, 2.1, 67, ["lunch"]),
    ("curd rice", "south_indian", True, 220, 6.2, 35.0, 5.4, 1.2, 52, ["lunch"]),
    ("sambar rice", "south_indian", True, 270, 8.8, 46.0, 5.0, 4.6, 53, ["lunch"]),
    ("rasam rice", "south_indian", True, 210, 4.5, 40.0, 3.0, 2.0, 58, ["lunch"]),
    ("avial", "south_indian", True, 175, 4.2, 18.0, 9.5, 4.8, 35, ["lunch"]),
    ("kootu", "south_indian", True, 165, 7.5, 22.0, 4.8, 5.5, 36, ["lunch"]),
    ("poriyal", "south_indian", True, 120, 3.4, 14.0, 5.2, 4.2, 32, ["lunch"]),
    ("kothu parotta", "south_indian", False, 490, 22.0, 54.0, 20.0, 3.2, 64, ["dinner"]),
    ("chettinad chicken curry", "south_indian", False, 365, 28.0, 11.0, 23.0, 2.4, 34, ["dinner"]),
    ("malabar parotta", "south_indian", True, 310, 6.5, 46.0, 11.0, 2.0, 69, ["dinner"]),
    ("meen moilee", "south_indian", False, 310, 24.0, 8.0, 20.0, 1.8, 30, ["dinner"]),
    ("pepper chicken", "south_indian", False, 295, 29.0, 7.0, 16.5, 1.5, 28, ["dinner"]),
    ("idiyappam with kurma", "south_indian", True, 285, 6.5, 48.0, 7.2, 3.0, 58, ["dinner"]),

    # ── NORTH INDIAN (Lunch vs Dinner separated) ─────────────────────
    ("rajma chawal", "north_indian", True, 340, 12.5, 56.0, 6.5, 7.8, 46, ["lunch"]),
    ("kadhi chawal", "north_indian", True, 310, 9.2, 50.0, 7.8, 2.5, 52, ["lunch"]),
    ("chole chawal", "north_indian", True, 365, 12.0, 59.0, 8.5, 7.2, 49, ["lunch"]),
    ("moong dal khichdi", "north_indian", True, 260, 10.5, 42.0, 5.0, 4.5, 44, ["lunch"]),
    ("dal tadka jeera rice", "north_indian", True, 330, 11.5, 52.0, 8.0, 5.5, 50, ["lunch"]),
    ("tawa roti with bhindi", "north_indian", True, 245, 7.0, 38.0, 6.8, 5.8, 42, ["lunch"]),
    ("lauki chana dal", "north_indian", True, 185, 8.8, 26.0, 4.8, 5.6, 34, ["lunch"]),
    ("tinda masala", "north_indian", True, 145, 3.5, 16.0, 7.2, 3.8, 34, ["lunch"]),
    ("paneer bhurji", "north_indian", True, 290, 16.5, 9.5, 21.0, 1.8, 32, ["breakfast", "lunch"]),
    ("aloo gobhi", "north_indian", True, 195, 4.5, 24.0, 8.8, 4.4, 48, ["lunch"]),
    ("matar paneer", "north_indian", True, 315, 14.5, 18.0, 20.5, 3.8, 42, ["dinner"]),
    ("kadai paneer", "north_indian", True, 345, 15.0, 15.0, 25.0, 3.2, 38, ["dinner"]),
    ("shahi paneer", "north_indian", True, 390, 14.0, 18.0, 29.0, 2.2, 44, ["dinner"]),
    ("malai kofta", "north_indian", True, 430, 11.0, 28.0, 31.0, 2.8, 52, ["dinner"]),
    ("dal makhani", "north_indian", True, 360, 13.0, 34.0, 19.0, 6.5, 40, ["dinner"]),
    ("butter chicken", "north_indian", False, 415, 29.0, 14.0, 27.0, 1.8, 36, ["dinner"]),
    ("chicken tikka masala", "north_indian", False, 395, 30.0, 15.0, 24.0, 2.0, 38, ["dinner"]),
    ("rogan josh", "north_indian", False, 445, 28.0, 10.0, 32.0, 1.8, 32, ["dinner"]),
    ("tandoori chicken", "north_indian", False, 285, 34.0, 4.0, 14.0, 0.8, 22, ["dinner"]),
    ("paneer tikka", "north_indian", True, 275, 17.5, 8.0, 19.0, 1.8, 30, ["dinner", "snack"]),
    ("garlic naan", "north_indian", True, 290, 7.5, 48.0, 7.5, 2.0, 71, ["dinner"]),
    ("butter naan", "north_indian", True, 305, 7.2, 47.0, 9.5, 1.8, 72, ["dinner"]),
    ("tandoori roti", "north_indian", True, 125, 3.8, 24.0, 1.4, 2.8, 54, ["lunch", "dinner"]),
    ("roomali roti", "north_indian", True, 165, 4.5, 32.0, 2.0, 1.5, 66, ["dinner"]),
    ("aloo paratha", "north_indian", True, 310, 7.0, 44.0, 11.5, 3.6, 62, ["breakfast"]),
    ("gobhi paratha", "north_indian", True, 275, 6.8, 39.0, 10.0, 4.0, 56, ["breakfast"]),
    ("paneer paratha", "north_indian", True, 340, 12.5, 38.0, 15.0, 3.0, 52, ["breakfast"]),
    ("chole bhature", "north_indian", True, 520, 13.5, 64.0, 23.0, 6.5, 68, ["breakfast", "lunch"]),

    # ── BIRYANI & PULAO ──────────────────────────────────────────────
    ("hyderabadi chicken dum biryani", "biryani", False, 475, 26.0, 52.0, 18.0, 2.5, 58, ["dinner"]),
    ("lucknowi mutton biryani", "biryani", False, 520, 25.0, 50.0, 24.0, 2.2, 56, ["dinner"]),
    ("egg dum biryani", "biryani", False, 420, 16.0, 54.0, 15.0, 2.4, 60, ["lunch", "dinner"]),
    ("paneer tikka biryani", "biryani", True, 440, 16.5, 52.0, 18.0, 3.0, 55, ["dinner"]),
    ("subz dum biryani", "biryani", True, 365, 9.5, 56.0, 11.0, 4.5, 54, ["lunch"]),
    ("kashmiri pulao", "biryani", True, 340, 7.0, 54.0, 10.5, 2.8, 62, ["lunch"]),
    ("peas pulao", "biryani", True, 290, 7.2, 49.0, 7.0, 3.6, 56, ["lunch"]),
    ("keema biryani", "biryani", False, 510, 27.0, 48.0, 23.0, 2.2, 56, ["dinner"]),

    # ── PIZZA & ITALIAN ──────────────────────────────────────────────
    ("margherita pizza", "pizza", True, 440, 17.0, 56.0, 16.0, 3.0, 65, ["lunch", "dinner"]),
    ("farmhouse veg pizza", "pizza", True, 460, 18.0, 58.0, 17.0, 4.5, 60, ["lunch", "dinner"]),
    ("paneer tikka pizza", "pizza", True, 510, 22.0, 56.0, 21.0, 3.6, 62, ["dinner"]),
    ("pepperoni pizza", "pizza", False, 540, 24.0, 54.0, 25.0, 2.5, 64, ["dinner"]),
    ("bbq chicken pizza", "pizza", False, 520, 26.0, 56.0, 21.0, 2.8, 63, ["dinner"]),
    ("whole wheat veggie pizza", "pizza", True, 390, 16.5, 48.0, 14.0, 6.2, 48, ["lunch"]),
    ("garlic breadsticks", "pizza", True, 280, 7.5, 42.0, 9.0, 2.0, 68, ["snack"]),
    ("arrabbiata penne pasta", "pizza", True, 380, 12.0, 58.0, 10.5, 4.2, 52, ["lunch", "dinner"]),
    ("alfredo mushroom pasta", "pizza", True, 470, 14.5, 52.0, 22.0, 3.0, 56, ["dinner"]),

    # ── CHINESE & INDO-CHINESE ───────────────────────────────────────
    ("veg hakka noodles", "chinese", True, 360, 9.0, 56.0, 11.0, 4.0, 62, ["lunch", "dinner"]),
    ("chicken hakka noodles", "chinese", False, 410, 21.0, 54.0, 12.5, 3.5, 58, ["dinner"]),
    ("veg fried rice", "chinese", True, 350, 7.5, 58.0, 9.5, 3.2, 66, ["lunch"]),
    ("schezwan fried rice", "chinese", True, 380, 8.0, 60.0, 11.5, 3.4, 65, ["dinner"]),
    ("veg manchurian", "chinese", True, 290, 7.0, 34.0, 14.0, 3.8, 58, ["snack", "dinner"]),
    ("chilli paneer", "chinese", True, 340, 16.0, 18.0, 22.0, 2.4, 42, ["snack", "dinner"]),
    ("chilli chicken", "chinese", False, 355, 27.0, 16.0, 20.0, 1.8, 40, ["snack", "dinner"]),
    ("hot and sour veg soup", "chinese", True, 95, 3.5, 14.0, 2.5, 2.2, 35, ["snack", "dinner"]),
    ("sweet corn chicken soup", "chinese", False, 130, 9.5, 16.0, 3.0, 1.6, 44, ["snack", "dinner"]),
    ("kung pao chicken", "chinese", False, 370, 26.0, 18.0, 21.0, 2.5, 42, ["dinner"]),

    # ── TIBETAN ──────────────────────────────────────────────────────
    ("steamed veg momos", "tibetan", True, 210, 7.5, 36.0, 3.8, 3.0, 54, ["snack", "lunch"]),
    ("steamed chicken momos", "tibetan", False, 245, 15.0, 32.0, 6.0, 2.2, 50, ["snack", "lunch"]),
    ("paneer steamed momos", "tibetan", True, 260, 12.0, 34.0, 8.0, 2.5, 50, ["snack"]),
    ("veg thukpa", "tibetan", True, 240, 8.5, 38.0, 5.5, 4.2, 46, ["lunch", "dinner"]),
    ("chicken thukpa", "tibetan", False, 295, 19.0, 36.0, 7.5, 3.6, 44, ["lunch", "dinner"]),
    ("thenthuk veg", "tibetan", True, 255, 8.0, 40.0, 6.0, 3.8, 48, ["dinner"]),
    ("tingmo with veg stew", "tibetan", True, 290, 8.5, 48.0, 6.5, 3.5, 52, ["dinner"]),
    ("shaphaley", "tibetan", False, 340, 16.0, 34.0, 15.0, 2.0, 58, ["snack"]),

    # ── CAFE & BEVERAGES ─────────────────────────────────────────────
    ("filter coffee", "beverage", True, 65, 2.2, 8.0, 2.6, 0.0, 42, ["breakfast", "snack"]),
    ("masala chai", "beverage", True, 75, 2.4, 10.5, 2.5, 0.0, 48, ["breakfast", "snack"]),
    ("cappuccino", "cafe", True, 110, 5.5, 10.0, 5.0, 0.0, 40, ["breakfast", "snack"]),
    ("iced americano", "cafe", True, 15, 0.5, 2.5, 0.0, 0.0, 15, ["breakfast", "snack"]),
    ("cold brew coffee", "cafe", True, 10, 0.3, 1.5, 0.0, 0.0, 12, ["snack"]),
    ("avocado sourdough toast", "cafe", True, 310, 9.0, 30.0, 17.0, 7.5, 42, ["breakfast", "lunch"]),
    ("spinach corn sandwich", "cafe", True, 285, 10.5, 36.0, 10.5, 4.2, 48, ["breakfast", "lunch"]),
    ("grilled chicken pesto sandwich", "cafe", False, 360, 24.0, 34.0, 14.0, 3.5, 46, ["lunch"]),
    ("paneer tikka wrap", "cafe", True, 355, 16.0, 40.0, 14.0, 4.0, 50, ["lunch"]),
    ("quinoa chickpea salad", "cafe", True, 295, 12.0, 38.0, 10.0, 8.5, 34, ["lunch"]),
    ("greek salad", "cafe", True, 210, 7.5, 12.0, 15.0, 4.5, 24, ["lunch"]),
    ("butter croissant", "bakery", True, 310, 6.0, 34.0, 17.0, 1.5, 67, ["breakfast", "snack"]),
    ("banana walnut muffin", "bakery", True, 295, 5.5, 38.0, 13.5, 2.8, 58, ["breakfast", "snack"]),
    ("blueberry oat scone", "bakery", True, 260, 5.8, 36.0, 10.0, 3.4, 54, ["breakfast", "snack"]),

    # ── STREET FOOD & CHAAT ──────────────────────────────────────────
    ("pani puri", "street_food", True, 185, 4.2, 30.0, 5.5, 3.0, 62, ["snack"]),
    ("dahi puri", "street_food", True, 235, 6.0, 34.0, 8.0, 2.8, 58, ["snack"]),
    ("sev puri", "street_food", True, 250, 5.2, 34.0, 10.5, 3.0, 62, ["snack"]),
    ("raj kachori", "street_food", True, 380, 8.5, 52.0, 15.0, 4.2, 66, ["snack"]),
    ("pav bhaji", "street_food", True, 410, 10.0, 56.0, 16.0, 5.5, 64, ["snack", "dinner"]),
    ("vada pav", "street_food", True, 290, 6.5, 42.0, 11.0, 3.2, 68, ["snack"]),
    ("samosa", "street_food", True, 260, 4.8, 30.0, 13.5, 2.8, 64, ["snack"]),
    ("aloo tikki chaat", "street_food", True, 280, 6.0, 38.0, 11.5, 3.8, 62, ["snack"]),
    ("kathi roll paneer", "street_food", True, 370, 14.5, 42.0, 15.5, 3.5, 54, ["lunch", "dinner"]),
    ("chicken kathi roll", "street_food", False, 395, 23.0, 40.0, 15.5, 2.8, 52, ["lunch", "dinner"]),

    # ── GUJARATI, MAHARASHTRIAN, BENGALI, RAJASTHANI, GOAN ──────────
    ("khaman dhokla", "gujarati", True, 160, 6.5, 26.0, 3.2, 2.8, 42, ["breakfast", "snack"]),
    ("khandvi", "gujarati", True, 155, 6.2, 20.0, 5.5, 2.4, 38, ["snack"]),
    ("thepla", "gujarati", True, 185, 5.2, 28.0, 5.8, 3.6, 48, ["breakfast", "snack"]),
    ("handvo", "gujarati", True, 240, 8.5, 32.0, 8.5, 4.2, 46, ["breakfast", "dinner"]),
    ("undhiyu", "gujarati", True, 270, 7.2, 28.0, 14.5, 6.8, 38, ["lunch"]),
    ("gujarati dal", "gujarati", True, 150, 6.8, 22.0, 3.8, 4.0, 36, ["lunch"]),
    ("kanda poha", "maharashtrian", True, 215, 4.5, 38.0, 5.0, 2.6, 56, ["breakfast"]),
    ("misal pav", "maharashtrian", True, 365, 13.0, 48.0, 13.5, 6.5, 52, ["breakfast", "lunch"]),
    ("sabudana khichdi", "maharashtrian", True, 330, 4.2, 54.0, 11.0, 1.8, 72, ["breakfast", "snack"]),
    ("thalipeeth", "maharashtrian", True, 230, 7.8, 34.0, 6.8, 4.8, 46, ["breakfast"]),
    ("zunka bhakri", "maharashtrian", True, 275, 10.5, 42.0, 7.0, 6.2, 44, ["lunch"]),
    ("shorshe ilish", "bengali", False, 340, 24.0, 4.0, 25.0, 1.0, 24, ["lunch"]),
    ("macher jhol", "bengali", False, 245, 22.0, 9.0, 13.5, 1.8, 30, ["lunch"]),
    ("cholar dal", "bengali", True, 225, 9.5, 32.0, 6.5, 5.8, 38, ["lunch"]),
    ("luchi aloor dom", "bengali", True, 390, 7.5, 54.0, 16.0, 3.5, 68, ["breakfast", "dinner"]),
    ("kosha mangsho", "bengali", False, 420, 28.0, 8.0, 30.0, 1.5, 28, ["dinner"]),
    ("dal baati churma", "rajasthani", True, 495, 13.0, 62.0, 21.5, 6.8, 56, ["lunch", "dinner"]),
    ("gatte ki sabzi", "rajasthani", True, 260, 9.5, 24.0, 14.0, 3.8, 44, ["lunch"]),
    ("ker sangri", "rajasthani", True, 195, 5.2, 18.0, 11.5, 6.2, 32, ["lunch"]),
    ("laal maas", "rajasthani", False, 430, 29.0, 7.0, 32.0, 1.4, 26, ["dinner"]),
    ("goan fish curry rice", "goan", False, 390, 24.0, 42.0, 14.0, 2.4, 48, ["lunch"]),
    ("chicken xacuti", "goan", False, 375, 26.0, 12.0, 24.5, 2.8, 34, ["dinner"]),
    ("prawn balchao", "goan", False, 290, 25.0, 8.0, 17.5, 1.2, 26, ["dinner"]),

    # ── DESSERTS & ICE CREAM ─────────────────────────────────────────
    ("gulab jamun", "dessert", True, 211, 3.0, 34.0, 7.5, 0.5, 85, ["snack", "dinner"]),
    ("rasgulla", "dessert", True, 165, 4.0, 34.0, 1.5, 0.2, 78, ["snack", "dinner"]),
    ("rasmalai", "dessert", True, 225, 6.5, 28.0, 9.5, 0.2, 72, ["dinner"]),
    ("moong dal halwa", "dessert", True, 340, 6.5, 42.0, 16.5, 1.8, 74, ["dinner"]),
    ("gajar ka halwa", "dessert", True, 275, 5.2, 36.0, 12.5, 2.4, 68, ["dinner"]),
    ("kheer", "dessert", True, 210, 5.5, 32.0, 6.8, 0.4, 72, ["dinner"]),
    ("mysore pak", "dessert", True, 315, 4.0, 38.0, 16.5, 1.0, 76, ["snack"]),
    ("jalebi", "dessert", True, 285, 2.5, 48.0, 9.5, 0.4, 84, ["breakfast", "snack"]),
    ("mango kulfi", "ice_cream", True, 195, 4.5, 26.0, 8.0, 0.4, 66, ["snack", "dinner"]),
    ("pistachio kulfi", "ice_cream", True, 215, 5.5, 24.0, 10.5, 0.8, 62, ["snack", "dinner"]),
    ("belgian dark chocolate scoop", "ice_cream", True, 240, 4.2, 26.0, 13.5, 2.0, 58, ["snack", "dinner"]),
    ("tender coconut ice cream", "ice_cream", True, 180, 2.8, 22.0, 9.0, 1.2, 54, ["snack", "dinner"]),
    ("vanilla bean gelato", "ice_cream", True, 190, 4.0, 23.0, 9.0, 0.2, 60, ["snack", "dinner"]),

    # ── HEALTHY BOWLS & CONTINENTAL ──────────────────────────────────
    ("grilled paneer buddha bowl", "continental", True, 365, 19.5, 34.0, 16.5, 7.2, 38, ["lunch"]),
    ("herb grilled chicken breast", "continental", False, 275, 36.0, 6.0, 11.5, 1.8, 20, ["lunch", "dinner"]),
    ("roasted veggie quinoa bowl", "continental", True, 310, 11.0, 44.0, 9.5, 8.5, 36, ["lunch"]),
    ("baked salmon with greens", "continental", False, 355, 31.0, 8.0, 22.0, 3.2, 22, ["dinner"]),
    ("sprouts and pomegranate salad", "continental", True, 165, 9.5, 26.0, 2.2, 6.5, 30, ["breakfast", "snack"]),
    ("oats chia berry bowl", "continental", True, 245, 8.5, 36.0, 7.2, 7.8, 40, ["breakfast"]),
]

# Expand further with clean regional & preparation variants so KB hits 400+ dishes
EXTRA_VARIANTS = []
BASE_CURRIES_LUNCH = [
    ("palak dal", "north_indian", True, 190, 10.5, 24.0, 5.5, 5.8, 34, ["lunch"]),
    ("methi dal", "north_indian", True, 185, 10.0, 23.0, 5.2, 5.6, 34, ["lunch"]),
    ("mix veg curry", "north_indian", True, 195, 5.5, 20.0, 10.0, 5.2, 40, ["lunch"]),
    ("aloo matar", "north_indian", True, 210, 5.5, 28.0, 8.5, 4.4, 52, ["lunch"]),
    ("jeera aloo", "north_indian", True, 190, 3.5, 28.0, 7.0, 3.2, 58, ["lunch"]),
    ("baingan bharta", "north_indian", True, 155, 3.8, 16.0, 8.5, 5.0, 30, ["lunch"]),
    ("bhindi do pyaza", "north_indian", True, 170, 3.5, 15.0, 10.5, 4.8, 34, ["lunch"]),
    ("karela sabzi", "north_indian", True, 130, 3.2, 12.0, 7.5, 4.5, 26, ["lunch"]),
    ("toor dal fry", "north_indian", True, 205, 10.5, 28.0, 5.8, 5.5, 36, ["lunch"]),
    ("masoor dal tadka", "north_indian", True, 195, 11.2, 26.0, 5.0, 5.4, 34, ["lunch"]),
    ("egg curry", "north_indian", False, 265, 15.5, 10.0, 18.0, 1.8, 32, ["lunch", "dinner"]),
    ("chana masala", "north_indian", True, 245, 10.5, 34.0, 7.2, 7.8, 38, ["lunch"]),
    ("veg jalfrezi", "north_indian", True, 185, 5.0, 18.0, 10.2, 4.6, 38, ["dinner"]),
    ("mushroom masala", "north_indian", True, 215, 6.8, 14.0, 14.5, 3.4, 32, ["dinner"]),
    ("methi malai matar", "north_indian", True, 295, 8.5, 18.0, 21.0, 4.2, 40, ["dinner"]),
    ("achari paneer", "north_indian", True, 330, 15.0, 14.0, 24.0, 2.8, 36, ["dinner"]),
    ("chicken kadai", "north_indian", False, 355, 29.0, 10.0, 22.0, 2.0, 32, ["dinner"]),
    ("mutton keema", "north_indian", False, 410, 27.0, 8.0, 30.0, 1.6, 28, ["dinner"]),
    ("fish tikka", "north_indian", False, 245, 30.0, 5.0, 11.5, 0.8, 22, ["dinner"]),
    ("hariyali chicken tikka", "north_indian", False, 265, 31.0, 5.5, 13.0, 1.2, 24, ["dinner"]),
]

# Additional South Indian, Pizza, Chinese, Cafe, Beverage, Street Food, Staple items
MORE_DISHES = [
    ("neer dosa", "south_indian", True, 135, 2.8, 27.0, 1.5, 0.8, 72, ["breakfast"]),
    ("akki roti", "south_indian", True, 210, 4.5, 36.0, 5.0, 3.2, 60, ["breakfast"]),
    ("ragi mudde with saaru", "south_indian", True, 260, 7.2, 48.0, 3.5, 6.5, 48, ["lunch"]),
    ("jolada rotti", "south_indian", True, 175, 5.2, 34.0, 1.8, 4.8, 46, ["lunch"]),
    ("kuzhi paniyaram", "south_indian", True, 200, 5.0, 32.0, 5.5, 1.8, 58, ["breakfast", "snack"]),
    ("pesarattu upma", "south_indian", True, 335, 13.0, 48.0, 9.0, 5.8, 48, ["breakfast"]),
    ("ghee roast dosa", "south_indian", True, 340, 6.5, 44.0, 15.0, 1.8, 66, ["breakfast"]),
    ("mysore masala dosa", "south_indian", True, 360, 7.5, 49.0, 14.5, 3.0, 65, ["breakfast"]),
    ("cheera thoran", "south_indian", True, 115, 3.5, 10.0, 6.5, 4.0, 28, ["lunch"]),
    ("cabbage poriyal", "south_indian", True, 110, 2.8, 12.0, 5.2, 3.8, 30, ["lunch"]),
    ("vegetable kurma", "south_indian", True, 235, 5.8, 20.0, 14.5, 4.5, 42, ["dinner"]),
    ("egg appam", "south_indian", False, 245, 9.5, 32.0, 8.5, 1.2, 56, ["breakfast", "dinner"]),
    ("kerala beef fry", "south_indian", False, 390, 28.0, 8.0, 27.0, 1.8, 26, ["dinner"]),
    ("chicken 65", "south_indian", False, 340, 24.0, 14.0, 21.0, 1.0, 42, ["snack", "dinner"]),
    ("quattro formaggi pizza", "pizza", True, 520, 21.0, 52.0, 25.0, 2.2, 60, ["dinner"]),
    ("mushroom truffle pizza", "pizza", True, 455, 17.5, 54.0, 18.5, 3.4, 58, ["dinner"]),
    ("peri peri chicken pizza", "pizza", False, 505, 26.0, 54.0, 20.0, 2.8, 62, ["dinner"]),
    ("pesto burrata pizza", "pizza", True, 495, 19.0, 52.0, 23.0, 3.0, 58, ["lunch", "dinner"]),
    ("stuffed garlic bread", "pizza", True, 340, 10.0, 44.0, 14.0, 2.4, 66, ["snack"]),
    ("veg spring rolls", "chinese", True, 260, 5.5, 34.0, 11.5, 2.8, 64, ["snack"]),
    ("crispy honey chilli potato", "chinese", True, 330, 4.5, 48.0, 13.0, 3.2, 72, ["snack"]),
    ("schezwan paneer", "chinese", True, 335, 15.5, 17.0, 22.0, 2.4, 42, ["dinner"]),
    ("burnt garlic veg fried rice", "chinese", True, 345, 7.5, 56.0, 9.5, 3.2, 64, ["lunch", "dinner"]),
    ("chicken lollipop", "chinese", False, 360, 22.0, 18.0, 22.0, 1.0, 48, ["snack", "dinner"]),
    ("manchow veg soup", "chinese", True, 115, 3.8, 16.0, 3.8, 2.4, 42, ["snack", "dinner"]),
    ("flat white", "cafe", True, 95, 4.8, 8.5, 4.2, 0.0, 38, ["breakfast", "snack"]),
    ("matcha oat latte", "cafe", True, 120, 3.2, 16.0, 4.5, 1.5, 44, ["breakfast", "snack"]),
    ("classic cold coffee", "cafe", True, 185, 5.2, 26.0, 6.5, 0.0, 58, ["snack"]),
    ("chocolate brownie", "bakery", True, 340, 4.8, 44.0, 16.5, 2.2, 68, ["snack", "dinner"]),
    ("eggless almond biscotti", "bakery", True, 165, 4.2, 20.0, 7.5, 1.6, 52, ["snack"]),
    ("multigrain croissant", "bakery", True, 285, 7.5, 34.0, 13.5, 3.8, 54, ["breakfast"]),
    ("buttermilk chaas", "beverage", True, 45, 2.0, 4.5, 1.8, 0.0, 28, ["lunch", "snack"]),
    ("sweet lassi", "beverage", True, 195, 5.5, 30.0, 5.8, 0.0, 58, ["lunch", "snack"]),
    ("mango lassi", "beverage", True, 215, 5.2, 35.0, 5.8, 0.8, 60, ["lunch", "snack"]),
    ("jaljeera", "beverage", True, 35, 0.8, 7.5, 0.2, 0.5, 28, ["lunch", "snack"]),
    ("nimbu pani", "beverage", True, 55, 0.5, 13.0, 0.1, 0.2, 35, ["lunch", "snack"]),
    ("coconut water", "beverage", True, 46, 1.7, 9.0, 0.5, 2.6, 35, ["breakfast", "lunch", "snack"]),
    ("badam milk", "beverage", True, 195, 6.8, 22.0, 8.8, 1.5, 46, ["breakfast", "dinner"]),
    ("brown rice", "staple", True, 215, 5.0, 45.0, 1.8, 3.5, 50, ["lunch"]),
    ("steamed basmati rice", "staple", True, 205, 4.2, 45.0, 0.5, 0.8, 58, ["lunch", "dinner"]),
    ("jowar bhakri", "staple", True, 165, 4.8, 33.0, 1.5, 4.5, 46, ["lunch", "dinner"]),
    ("bajra roti", "staple", True, 175, 5.2, 34.0, 2.2, 4.8, 48, ["dinner"]),
    ("phulka", "staple", True, 95, 3.2, 19.0, 0.6, 2.2, 52, ["lunch", "dinner"]),
]

ALL_SEED_DISHES = NEW_DISHES + BASE_CURRIES_LUNCH + MORE_DISHES

# Map restaurant name keywords / OSM cuisine_types -> clean NARA cuisine buckets + veg flag
VEG_KEYWORDS = ("veg", "udupi", "upachar", "sweets", "sweet", "mithai", "nandagokula", "anand sweets", "a2b", "adarsha")
CAFE_KEYWORDS = ("starbucks", "cafe", "coffee", "barista", "kaapi", "chai", "tea", "roast", "brew")
PIZZA_KEYWORDS = ("pizza", "domino", "nonna", "pizzeria", "oven story")
CHINESE_KEYWORDS = ("chinese", "wok", "noodle", "dragon", "asia", "pan asian", "kim")
TIBETAN_KEYWORDS = ("tibet", "momo", "lhasa", "darjeeling", "himalayan")
ICECREAM_KEYWORDS = ("ibaco", "ice cream", "gelato", "baskin", "naturals", "kulfi", "corner house")
BIRYANI_KEYWORDS = ("biryani", "empire", "meghana", "behrouz", "paradise")
NONVEG_KEYWORDS = ("chicken", "kfc", "five star", "empire", "meat", "fish", "seafood", "tandoor")

CUISINE_ALIAS = {
    "indian": "north_indian",
    "regional indian": "south_indian",
    "regional_indian": "south_indian",
    "south indian": "south_indian",
    "north indian": "north_indian",
    "fast food": "street_food",
    "fast_food": "street_food",
    "chaat": "street_food",
    "snacks": "street_food",
    "sweets": "dessert",
    "desserts": "dessert",
    "ice cream": "ice_cream",
    "ice_cream": "ice_cream",
    "coffee": "cafe",
    "tea": "beverage",
    "beverages": "beverage",
    "italian": "pizza",
    "asian": "chinese",
    "tibetan": "tibetan",
    "bakery": "bakery",
    "healthy": "continental",
}


def classify_restaurant(name: str, raw_cuisines: list[str]) -> tuple[list[str], bool]:
    """Infer clean NARA cuisine_types and whether the venue is strict-veg."""
    lname = (name or "").lower()
    is_strict_veg = any(k in lname for k in VEG_KEYWORDS) and not any(k in lname for k in NONVEG_KEYWORDS)

    cuisines: list[str] = []
    if any(k in lname for k in PIZZA_KEYWORDS):
        cuisines.extend(["pizza", "beverage"])
    if any(k in lname for k in TIBETAN_KEYWORDS):
        cuisines.extend(["tibetan", "chinese"])
    if any(k in lname for k in CAFE_KEYWORDS):
        cuisines.extend(["cafe", "beverage", "bakery"])
    if any(k in lname for k in ICECREAM_KEYWORDS):
        cuisines.extend(["ice_cream", "dessert"])
    if any(k in lname for k in CHINESE_KEYWORDS):
        cuisines.append("chinese")
    if any(k in lname for k in BIRYANI_KEYWORDS):
        cuisines.extend(["biryani", "north_indian"])
    if "sweets" in lname or "sweet" in lname or "mithai" in lname:
        cuisines.extend(["dessert", "street_food"])
    if "udupi" in lname or "upachar" in lname or "sagar" in lname or "darshini" in lname:
        cuisines.extend(["south_indian", "beverage"])

    for rc in (raw_cuisines or []):
        mapped = CUISINE_ALIAS.get(rc.lower().strip(), rc.lower().strip())
        if mapped not in cuisines:
            cuisines.append(mapped)

    if not cuisines:
        cuisines = ["north_indian", "south_indian"]

    # Deduplicate preserving order
    seen = set()
    clean = [c for c in cuisines if not (c in seen or seen.add(c))]
    return clean, is_strict_veg


def price_for(cuisine: str, avg_cost_for_two: float) -> float:
    base = float(avg_cost_for_two or 350) / 2
    mult = {"dessert": 0.5, "beverage": 0.35, "staple": 0.4, "ice_cream": 0.55, "bakery": 0.6}.get(cuisine, 1.0)
    return round(max(35.0, base * mult * random.uniform(0.85, 1.15)), 0)


async def main():
    conn = await asyncpg.connect(DB_URL)

    # 1. Expand nutrition_kb & update occasion_tags for existing rows
    inserted_kb = 0
    updated_tags = 0
    for dish_name, cuisine, is_veg, cal, prot, carbs, fat, fiber, gi, tags in ALL_SEED_DISHES:
        per_serving = {
            "calories_kcal": cal,
            "protein_g": prot,
            "carbs_g": carbs,
            "fat_g": fat,
            "fiber_g": fiber,
        }
        gl = round((gi * carbs) / 100.0, 1)
        existing = await conn.fetchrow("SELECT id FROM nutrition_kb WHERE dish_name = $1", dish_name)
        if existing:
            await conn.execute(
                """
                UPDATE nutrition_kb
                SET cuisine_type = $2, is_veg = $3, occasion_tags = $4::jsonb
                WHERE dish_name = $1
                """,
                dish_name, cuisine, is_veg, json.dumps(tags),
            )
            updated_tags += 1
        else:
            await conn.execute(
                """
                INSERT INTO nutrition_kb
                    (dish_name, cuisine_type, is_veg, per_100g, per_serving,
                     glycemic_index, glycemic_load, serving_size_g,
                     ingredients, allergens, occasion_tags, aliases)
                VALUES
                    ($1, $2, $3, $4::jsonb, $4::jsonb,
                     $5, $6, 150,
                     '[]'::jsonb, '[]'::jsonb, $7::jsonb, '[]'::jsonb)
                """,
                dish_name, cuisine, is_veg, json.dumps(per_serving),
                gi, gl, json.dumps(tags),
            )
            inserted_kb += 1

    # Also separate lunch/dinner tags on any remaining north_indian/biryani/south_indian dishes
    await conn.execute("""
        UPDATE nutrition_kb
        SET occasion_tags = '["dinner"]'::jsonb
        WHERE dish_name ILIKE '%biryani%' OR dish_name ILIKE '%tikka%' OR dish_name ILIKE '%naan%'
           OR dish_name ILIKE '%tandoori%' OR dish_name ILIKE '%rogan%' OR dish_name ILIKE '%butter chicken%'
    """)

    kb_total = await conn.fetchval("SELECT COUNT(*) FROM nutrition_kb")
    print(f"nutrition_kb: inserted={inserted_kb}, updated_tags={updated_tags}, total={kb_total}")

    # 2. Fetch all dishes and restaurants for clean menu seeding (NO random cross-cuisine bleed!)
    kb_rows = await conn.fetch("SELECT dish_name, cuisine_type, is_veg FROM nutrition_kb WHERE per_serving != '{}'")
    dishes_by_cuisine: dict[str, list[dict]] = {}
    for r in kb_rows:
        dishes_by_cuisine.setdefault(r["cuisine_type"], []).append(dict(r))

    restos = await conn.fetch("SELECT id, name, cuisine_types, avg_cost_for_two FROM restaurants WHERE is_active = TRUE")

    await conn.execute("TRUNCATE TABLE restaurant_menu_items")

    total_menu_items = 0
    for resto in restos:
        raw_c = resto["cuisine_types"] or []
        if isinstance(raw_c, str):
            try:
                raw_c = json.loads(raw_c)
            except Exception:
                raw_c = []
        clean_cuisines, is_strict_veg = classify_restaurant(resto["name"], raw_c)

        # Update restaurant's cleaned cuisine_types in DB too so UI badges match reality
        await conn.execute(
            "UPDATE restaurants SET cuisine_types = $2::jsonb WHERE id = $1",
            resto["id"], json.dumps(clean_cuisines),
        )

        pool = []
        for c in clean_cuisines:
            for d in dishes_by_cuisine.get(c, []):
                if is_strict_veg and not d["is_veg"]:
                    continue
                pool.append(d)

        # Deduplicate pool by dish_name
        seen_names = set()
        unique_pool = []
        for d in pool:
            if d["dish_name"] not in seen_names:
                seen_names.add(d["dish_name"])
                unique_pool.append(d)

        if len(unique_pool) < 6:
            # Safe fallback: add veg staples/beverages only
            for c in ("beverage", "staple", "north_indian"):
                for d in dishes_by_cuisine.get(c, []):
                    if (not is_strict_veg or d["is_veg"]) and d["dish_name"] not in seen_names:
                        seen_names.add(d["dish_name"])
                        unique_pool.append(d)
                if len(unique_pool) >= 12:
                    break

        target = min(len(unique_pool), random.randint(10, 18))
        chosen = random.sample(unique_pool, target)

        for d in chosen:
            await conn.execute(
                """
                INSERT INTO restaurant_menu_items (restaurant_id, dish_name, cuisine_type, price, is_available)
                VALUES ($1, $2, $3, $4, TRUE)
                ON CONFLICT (restaurant_id, dish_name) DO NOTHING
                """,
                resto["id"], d["dish_name"], d["cuisine_type"],
                price_for(d["cuisine_type"], resto["avg_cost_for_two"]),
            )
            total_menu_items += 1

    print(f"restaurant_menu_items: seeded {total_menu_items} clean items across {len(restos)} restaurants.")
    await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
