import cv2
import numpy as np
import base64
import datetime
import bcrypt
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
from database import SessionLocal, engine, Base
from models import (
    EventRule, SeatingProfile, InventoryAsset,
    DecorationItem, SavedEvent, User,
)
from seed_data import seed

app = Flask(__name__)
CORS(app)

# Auto-create and seed on startup
Base.metadata.create_all(bind=engine)
seed()

# Fixed zone footprints (sqft) — adjustable defaults
DEFAULT_ZONES = {
    "stage": {"percent": 0.12, "label": "Stage / Backdrop"},
    "entrance": {"percent": 0.05, "label": "Entrance Path"},
    "food": {"percent": 0.12, "label": "Food Counters"},
    "decor": {"percent": 0.06, "label": "Décor / Photo Booth"},
    "aisle": {"percent": 0.10, "label": "Aisles / Circulation"},
}

DEFAULT_BUDGET_SPLIT = {
    "decoration": 25,
    "seating": 20,
    "stage": 15,
    "lighting": 10,
    "food": 25,
    "misc": 5,
}

def db():
    return SessionLocal()

def get_json_data():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {}
    return data

# ═══════════════════════════════════════════════════════════
# REAL DECORATION IMAGES (Open Area Setups)
# ═══════════════════════════════════════════════════════════

STYLE_TEMPLATES = [
    {"id": "royal-floral", "name": "Royal Floral",
     "desc": "Grand open-air floral stage, draped white fabric, and chandeliers.",
     "img": "https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop"},
    {"id": "minimalist-white", "name": "Minimalist White",
     "desc": "Clean, modern open hall with elegant white drapery and subtle lighting.",
     "img": "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop"},
    {"id": "rustic-outdoor", "name": "Rustic Outdoor",
     "desc": "Wooden accents, warm string lights, and a cozy outdoor lawn setup.",
     "img": "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?q=80&w=1200&auto=format&fit=crop"},
    {"id": "modern-neon", "name": "Modern Neon",
     "desc": "Vibrant LED uplighting and neon signs for a modern open-space party.",
     "img": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format&fit=crop"},
    {"id": "traditional-indian", "name": "Traditional Indian",
     "desc": "Rich marigold garlands, vibrant drapes, and traditional mandap setup.",
     "img": "https://images.unsplash.com/photo-1587271334897-5cc8dc6b668e?q=80&w=1200&auto=format&fit=crop"},
    {"id": "bohemian", "name": "Bohemian Dream",
     "desc": "Macrame backdrops, pampas grass, and relaxed outdoor lounge seating.",
     "img": "https://images.unsplash.com/photo-1478146896981-b80fe463b330?q=80&w=1200&auto=format&fit=crop"},
    {"id": "winter-wonderland", "name": "Winter Wonderland",
     "desc": "Frosted branches, icy blue lighting, and white floral arrangements.",
     "img": "https://images.unsplash.com/photo-1512389142860-9c449e58a543?q=80&w=1200&auto=format&fit=crop"},
    {"id": "vintage-glam", "name": "Vintage Glam",
     "desc": "Gold sequins, rich velvet drapes, and crystal chandeliers.",
     "img": "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1200&auto=format&fit=crop"},
    {"id": "tropical-luau", "name": "Tropical Luau",
     "desc": "Palm leaves, tiki torches, and vibrant floral arrangements outdoors.",
     "img": "https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1200&auto=format&fit=crop"},
    {"id": "gothic-elegance", "name": "Gothic Elegance",
     "desc": "Dark romantic drapes, black candles, and deep red rose accents.",
     "img": "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop"},
    {"id": "pastel-dream", "name": "Pastel Dream",
     "desc": "Soft pinks, lavender balloon arches, and pastel drapery.",
     "img": "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?q=80&w=1200&auto=format&fit=crop"},
    {"id": "industrial-chic", "name": "Industrial Chic",
     "desc": "Exposed brick, Edison bulbs, and metallic geometric centerpieces.",
     "img": "https://images.unsplash.com/photo-1505366373801-44754d5887e7?q=80&w=1200&auto=format&fit=crop"},
    {"id": "black-gold-luxe", "name": "Black Gold Luxe",
     "desc": "Jet black drapes accented with striking gold geometric details.",
     "img": "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?q=80&w=1200&auto=format&fit=crop"},
    {"id": "garden-party", "name": "Garden Party",
     "desc": "Lush greenery walls, floral installations, and wicker furniture.",
     "img": "https://images.unsplash.com/photo-1520854221256-17451cc331bf?q=80&w=1200&auto=format&fit=crop"},
    {"id": "art-deco", "name": "Art Deco",
     "desc": "Geometric gold patterns, mirrored accents, and bold black and gold.",
     "img": "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=1200&auto=format&fit=crop"},
]
# ═══════════════════════════════════════════════════════════
# API ROUTES
# ═══════════════════════════════════════════════════════════

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/api/events", methods=["GET"])
def list_events():
    d = db()
    rows = d.query(EventRule).all()
    result = [{"id": e.id, "name": e.name, "category": e.category, "min_area": e.min_area, "base_cost_factor": e.base_cost_factor} for e in rows]
    d.close()
    return jsonify(result)

@app.route("/api/classify", methods=["POST"])
def classify():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    area = length * width
    d = db()
    events = d.query(EventRule).all()
    compatible = []
    for e in events:
        compatible.append({"name": e.name, "category": e.category, "min_area": e.min_area, "compatible": area >= e.min_area, "shortfall": max(0, e.min_area - area)})
    d.close()
    return jsonify({"total_area": area, "events": compatible})

@app.route("/api/zones", methods=["POST"])
def zones():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    total = length * width
    breakdown = {}
    used = 0
    for key, meta in DEFAULT_ZONES.items():
        val = total * meta["percent"]
        breakdown[key] = {"label": meta["label"], "area": round(val, 2), "percent": meta["percent"] * 100}
        used += val
    usable = total - used
    return jsonify({"total_area": round(total, 2), "zones": breakdown, "usable_area": round(usable, 2), "usable_percent": round((usable / total) * 100, 2) if total else 0})

@app.route("/api/seating", methods=["POST"])
def seating():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    total = length * width
    used_pct = sum(m["percent"] for m in DEFAULT_ZONES.values())
    usable = total * (1 - used_pct)
    d = db()
    profiles = d.query(SeatingProfile).all()
    result = []
    for p in profiles:
        capacity = int(usable // p.sqft_per_person) if p.sqft_per_person else 0
        result.append({"name": p.name, "description": p.description, "sqft_per_person": p.sqft_per_person, "capacity": capacity})
    d.close()
    return jsonify({"usable_area": round(usable, 2), "layouts": result})

@app.route("/api/decoration", methods=["POST"])
def decoration():
    data = get_json_data()
    theme = data.get("theme", "Birthday")
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    guests = int(data.get("guests", 0))
    area = length * width

    d = db()
    items = d.query(DecorationItem).filter(DecorationItem.theme == theme).all()
    
    result = []
    total_cost = 0

    # Basic logic to scale items based on guests and area
    # If you have more guests, you need more centerpieces, etc.
    quantity_multiplier = max(1, guests // 50) # 1 set per 50 guests

    for it in items:
        # Calculate quantity: either based on area (sqft) or guests
        if "Backdrop" in it.item_name or "Arch" in it.item_name:
            qty = 1 # Only 1 stage/backdrop
        elif "Table" in it.item_name or "Centerpiece" in it.item_name:
            qty = max(1, guests // 8) # 1 centerpiece per 8 guests (round table)
        else:
            qty = quantity_multiplier

        item_total = it.cost_per_sqft * area if it.cost_per_sqft > 0 else it.cost_per_sqft * qty
        if it.cost_per_sqft <= 0: 
            # If cost_per_sqft is 0 in DB, use a base flat rate
            item_total = qty * 1500 # Default base cost per item

        total_cost += item_total
        
        result.append({
            "item": it.item_name,
            "quantity": qty,
            "unit": "pcs" if qty > 1 else "set",
            "cost": round(item_total, 2),
        })

    d.close()
    
    # Format the currency
    return jsonify({
        "theme": theme, 
        "items": result, 
        "estimated_cost": round(total_cost, 2),
        "area": round(area, 2),
        "guests": guests
    })
@app.route("/api/budget", methods=["POST"])
def budget():
    data = get_json_data()
    total = float(data.get("total_budget", 0))
    split = data.get("split") or DEFAULT_BUDGET_SPLIT
    s = sum(split.values())
    if s == 0:
        return jsonify({"error": "Sum of percentages cannot be zero"}), 400
    breakdown = {}
    allocated = 0
    for k, v in split.items():
        amt = total * (v / s)
        breakdown[k] = {"percent": round(v, 2), "amount": round(amt, 2)}
        allocated += amt
    return jsonify({"total_budget": total, "breakdown": breakdown, "allocated": round(allocated, 2), "remaining": round(total - allocated, 2)})

@app.route("/api/assets", methods=["GET"])
def assets():
    d = db()
    rows = d.query(InventoryAsset).all()
    result = [{"id": a.id, "name": a.component_name, "length": a.length, "width": a.width, "cost": a.base_rental_cost} for a in rows]
    d.close()
    return jsonify(result)

@app.route("/api/report", methods=["POST"])
def report():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    theme = data.get("theme", "Birthday")
    budget_total = float(data.get("total_budget", 50000))
    seating = data.get("seating", "Theatre")
    total_area = length * width
    used_pct = sum(m["percent"] for m in DEFAULT_ZONES.values())
    usable = total_area * (1 - used_pct)
    d = db()
    profiles = d.query(SeatingProfile).all()
    profile = next((p for p in profiles if p.name == seating), profiles[0])
    capacity = int(usable // profile.sqft_per_person)
    decos = d.query(DecorationItem).filter(DecorationItem.theme == theme).all()
    deco_items = [{"item": x.item_name, "cost": round(x.cost_per_sqft * total_area, 2)} for x in decos]
    deco_cost = sum(i["cost"] for i in deco_items)
    d.close()
    budget_breakdown = {k: round(budget_total * v / 100, 2) for k, v in DEFAULT_BUDGET_SPLIT.items()}
    return jsonify({"total_area": round(total_area, 2), "usable_area": round(usable, 2), "seating_style": seating, "estimated_capacity": capacity, "theme": theme, "decoration": deco_items, "decoration_cost": round(deco_cost, 2), "budget": budget_breakdown, "zones": DEFAULT_ZONES})

# ═══════════════════════════════════════════════════════════
# AUTHENTICATION
# ═══════════════════════════════════════════════════════════
def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def _check_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except Exception:
        return False

@app.route("/api/signup", methods=["POST"])
def signup():
    data = get_json_data()
    email = (data.get("email") or "").strip().lower()
    name = (data.get("name") or "").strip()
    password = data.get("password") or ""
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify({"error": "Invalid email format"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    if not name:
        return jsonify({"error": "Name is required"}), 400
    d = db()
    if d.query(User).filter(User.email == email).first():
        d.close()
        return jsonify({"error": "Email already registered"}), 409
    user = User(email=email, name=name, password_hash=_hash_password(password), created_at=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    d.add(user)
    d.commit()
    uid = user.id
    d.close()
    return jsonify({"user": {"id": uid, "email": email, "name": name}, "message": "Account created"})


# ═══════════════════════════════════════════════════════════
# SAVED EVENTS (USER SPECIFIC)
# ═══════════════════════════════════════════════════════════
@app.route("/api/save-event", methods=["POST"])
def save_event():
    data = get_json_data()
    user_id = data.get("user_id")
    if not user_id:
        return jsonify({"error": "Login required"}), 401

    length = float(data["length"])
    width = float(data["width"])
    theme = data.get("theme", "Birthday")
    seating = data.get("seating", "Theatre")
    budget = float(data.get("budget", 50000))
    venue_name = data.get("venue_name", "Untitled")

    total = length * width
    used_pct = sum(m["percent"] for m in DEFAULT_ZONES.values())
    usable = total * (1 - used_pct)

    d = db()
    profile = d.query(SeatingProfile).filter(SeatingProfile.name == seating).first()
    capacity = int(usable // profile.sqft_per_person) if profile else 0

    event = SavedEvent(
        user_id=int(user_id),
        venue_name=venue_name,
        length=length, width=width,
        theme=theme, seating=seating,
        budget=budget, capacity=capacity,
        created_at=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    )
    d.add(event)
    d.commit()
    event_id = event.id
    d.close()
    return jsonify({"id": event_id, "message": "Saved successfully"})

@app.route("/api/saved-events", methods=["GET"])
def list_saved():
    user_id = request.args.get("user_id", type=int)
    if not user_id:
        return jsonify({"error": "user_id required"}), 400

    d = db()
    rows = d.query(SavedEvent).filter(SavedEvent.user_id == user_id) \
           .order_by(SavedEvent.id.desc()).all()
    out = [{
        "id": r.id, "venue_name": r.venue_name,
        "length": r.length, "width": r.width,
        "theme": r.theme, "seating": r.seating,
        "budget": r.budget, "capacity": r.capacity,
        "created_at": r.created_at,
    } for r in rows]
    d.close()
    return jsonify(out)

@app.route("/api/saved-events/<int:eid>", methods=["DELETE"])
def delete_saved(eid):
    d = db()
    row = d.get(SavedEvent, eid)
    if row:
        d.delete(row)
        d.commit()
    d.close()
    return jsonify({"deleted": eid})

# ═══════════════════════════════════════════════════════════
# OPENCV UPLOAD
# ═══════════════════════════════════════════════════════════
@app.route("/api/upload-plan", methods=["POST"])
def upload_plan():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    scale = float(request.form.get("scale", 10))
    img_bytes = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(img_bytes, cv2.IMREAD_COLOR)
    if img is None:
        return jsonify({"error": "Could not decode image"}), 400
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY_INV)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return jsonify({"error": "No contours found"}), 400
    largest = max(contours, key=cv2.contourArea)
    peri = cv2.arcLength(largest, True)
    approx = cv2.approxPolyDP(largest, 0.02 * peri, True)
    x, y, w, h = cv2.boundingRect(approx)
    length_ft = round(h / scale, 2)
    width_ft = round(w / scale, 2)
    overlay = img.copy()
    cv2.drawContours(overlay, [approx], -1, (0, 255, 0), 3)
    cv2.rectangle(overlay, (x, y), (x + w, y + h), (255, 0, 0), 2)
    cv2.putText(overlay, f"{width_ft:.1f}ft x {length_ft:.1f}ft", (x + 5, y + 25), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 200, 0), 2)
    _, buf = cv2.imencode(".png", overlay)
    b64 = base64.b64encode(buf.tobytes()).decode("utf-8")
    return jsonify({"detected_length": length_ft, "detected_width": width_ft, "pixels": {"w": int(w), "h": int(h)}, "scale_px_per_ft": scale, "preview": f"data:image/png;base64,{b64}", "contours_detected": len(contours)})

# ═══════════════════════════════════════════════════════════
# AUTO-LAYOUT & DECORATION STYLES
# ═══════════════════════════════════════════════════════════
@app.route("/api/auto-layout", methods=["POST"])
def auto_layout():
    data = request.get_json()
    L = float(data.get("length", 40))
    W = float(data.get("width", 30))
    guests = int(data.get("guests", 0))
    selected = data.get("assets", [])
    seating_style = data.get("seating", "Theatre")

    # Override seating style based on selected assets
    if "Round Table" in selected:
        seating_style = "Round Table"
    elif "Rectangular Table" in selected or "Dining" in seating_style:
        seating_style = "Dining"
    elif "Chair" in selected or "Theatre" in seating_style:
        seating_style = "Theatre"

    total = L * W
    layout = {"total_area": round(total, 2), "guests_requested": guests, "blocks": []}

    # ─── 1. GRAND STAGE (Top) ───
    stage_h = L * 0.20 if "Stage Deck" in selected else 0
    if stage_h > 0:
        layout["blocks"].append({
            "name": "Grand Stage", "x": 0, "y": 0,
            "w": W, "h": stage_h, "color": "#a78bfa", "type": "stage",
        })
    start_y = stage_h + 2

    # ─── 2. ENTRANCE / EXIT (Bottom Center) ───
    entry_w = W * 0.20
    entry_h = max(6, L * 0.10)
    entry_y = L - entry_h
    
    layout["blocks"].append({
        "name": "Entrance", "x": (W - entry_w) / 2, "y": entry_y,
        "w": entry_w, "h": entry_h, "color": "#38bdf8", "type": "zone",
    })

    # ─── 3. DEDICATED FOOD & PHOTO STRIPS (Sides) ───
    side_w = W * 0.25 # Food/Photo get 25% of the width each!
    avail_h = entry_y - start_y - 2
    side_y = start_y + (avail_h * 0.1) # Centered vertically

    if "Food Counter" in selected:
        layout["blocks"].append({
            "name": "Food", "x": W - side_w, "y": side_y,
            "w": side_w, "h": avail_h * 0.8, "color": "#fb923c", "type": "zone",
        })

    if "Photo Booth" in selected:
        layout["blocks"].append({
            "name": "Photo", "x": 0, "y": side_y,
            "w": side_w, "h": avail_h * 0.8, "color": "#f472b6", "type": "zone",
        })

    # ─── 4. CENTRAL AISLE ───
    aisle_w = max(4, W * 0.10)
    aisle_x = (W - aisle_w) / 2
    
    layout["blocks"].append({
        "name": "Aisle", "x": aisle_x, "y": start_y,
        "w": aisle_w, "h": avail_h + 1, "color": "#facc15", "type": "aisle",
    })

    # ─── 5. SEATING AREAS (Between Aisle and Side Strips) ───
    left_space_w = aisle_x - (side_w if "Photo Booth" in selected else 0) - 2
    right_space_w = (W - aisle_x - aisle_w) - (side_w if "Food Counter" in selected else 0) - 2
    seat_h_side = avail_h

    if guests > 0 and seat_h_side > 4:
        if seating_style == "Round Table":
            aw, ah = 5, 5
            chairs_per_unit = 8
        elif seating_style == "Dining":
            aw, ah = 6, 3
            chairs_per_unit = 6
        else: # Theatre
            aw, ah = 2, 2
            chairs_per_unit = 1

        gap = 1.5
        cols_L = max(1, int((left_space_w + gap) // (aw + gap)))
        cols_R = max(1, int((right_space_w + gap) // (aw + gap)))
        rows = max(1, int((seat_h_side + gap) // (ah + gap)))
        
        max_cap = (cols_L * rows + cols_R * rows) * chairs_per_unit
        units_needed = -(-guests // chairs_per_unit)
        
        idx = 0
        def draw_side(start_x, max_c, side_units):
            nonlocal idx
            if side_units <= 0: return
            c_needed = min(max_c, side_units)
            r_needed = -(-side_units // c_needed)
            grid_h = r_needed * ah + (r_needed - 1) * gap
            offset_y = start_y + max(0, (seat_h_side - grid_h) / 2)
            
            for r in range(r_needed):
                for c in range(c_needed):
                    if idx >= units_needed: break
                    layout["blocks"].append({
                        "name": f"{seating_style} #{idx + 1}", 
                        "x": round(start_x + c * (aw + gap), 2), 
                        "y": round(offset_y + r * (ah + gap), 2),
                        "w": aw, "h": ah, "color": "#4ade80", "type": "furniture",
                    })
                    idx += 1

        # Calculate how many go left vs right
        units_per_side = units_needed // 2
        draw_side(2 + (side_w if "Photo Booth" in selected else 0), cols_L, units_per_side)
        draw_side(aisle_x + aisle_w + 2, cols_R, units_needed - units_per_side)

        layout["seating_grid"] = {
            "placed_units": idx, "chairs_total": idx * chairs_per_unit,
            "capacity": max_cap, "fits": guests <= max_cap,
            "overflow": max(0, guests - max_cap),
        }

    return jsonify(layout)

@app.route("/api/decoration-styles", methods=["POST"])
def decoration_styles():
    data = get_json_data()
    L = float(data.get("length", 40))
    W = float(data.get("width", 30))
    theme = data.get("theme", "Birthday")
    guests = int(data.get("guests", 100))
    offset = int(data.get("offset", 0))
    limit = int(data.get("limit", 5))

    results = []
    for i in range(limit):
        idx = offset + i
        template = STYLE_TEMPLATES[idx % len(STYLE_TEMPLATES)]
        variant = idx // len(STYLE_TEMPLATES)

        display_name = template["name"]
        if variant > 0:
            display_name += f" (Style {variant + 1})"

        results.append({
            "id": f"{template['id']}-v{variant}",
            "name": display_name,
            "description": template["desc"],
            "image": template["img"],  # <--- Uses the new High-Res URL
            "dimensions": {"length": L, "width": W, "guests": guests},
        })

    total_available = len(STYLE_TEMPLATES) * 20
    return jsonify({"styles": results, "theme": theme, "offset": offset, "limit": limit, "has_more": offset + limit < total_available, "next_offset": offset + limit})

    # ═══════════════════════════════════════════════════════════
# AUTHENTICATION
# ═══════════════════════════════════════════════════════════

def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def _check_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except Exception:
        return False

@app.route("/api/login", methods=["POST"])
def login():
    data = get_json_data()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    d = db()
    user = d.query(User).filter(User.email == email).first()
    if not user or not _check_password(password, user.password_hash):
        d.close()
        return jsonify({"error": "Invalid email or password"}), 401

    # Return user + their saved events
    events = d.query(SavedEvent).filter(SavedEvent.user_id == user.id) \
             .order_by(SavedEvent.id.desc()).all()
    events_out = [{
        "id": e.id, "venue_name": e.venue_name,
        "length": e.length, "width": e.width,
        "theme": e.theme, "seating": e.seating,
        "budget": e.budget, "capacity": e.capacity,
        "created_at": e.created_at,
    } for e in events]

    out = {
        "user": {"id": user.id, "email": user.email, "name": user.name},
        "saved_events": events_out,
    }
    d.close()
    return jsonify(out)
 
if __name__ == "__main__":
    app.run(debug=True, port=5000)