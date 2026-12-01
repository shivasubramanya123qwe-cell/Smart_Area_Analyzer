from database import SessionLocal, engine, Base
from models import EventRule, SeatingProfile, InventoryAsset, DecorationItem


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(EventRule).count() == 0:
        events = [
            EventRule(name="Engagement", category="Family", min_area=800, base_cost_factor=1.2),
            EventRule(name="Reception", category="Family", min_area=1500, base_cost_factor=1.5),
            EventRule(name="Birthday", category="Family", min_area=300, base_cost_factor=0.8),
            EventRule(name="Housewarming", category="Family", min_area=400, base_cost_factor=0.9),
            EventRule(name="Seminar", category="Corporate", min_area=500, base_cost_factor=1.0),
            EventRule(name="Workshop", category="Corporate", min_area=400, base_cost_factor=0.9),
            EventRule(name="Conference", category="Corporate", min_area=1000, base_cost_factor=1.4),
        ]
        db.add_all(events)

    if db.query(SeatingProfile).count() == 0:
        seats = [
            SeatingProfile(name="Theatre", sqft_per_person=6, description="High-density rows"),
            SeatingProfile(name="Dining", sqft_per_person=12, description="Structured pairs"),
            SeatingProfile(name="Round Table", sqft_per_person=15, description="Cluster clearances"),
            SeatingProfile(name="U-Shape", sqft_per_person=20, description="Perimeter alignment"),
        ]
        db.add_all(seats)

    if db.query(InventoryAsset).count() == 0:
        assets = [
            InventoryAsset(component_name="Round Table", length=5, width=5, base_rental_cost=150),
            InventoryAsset(component_name="Rectangular Table", length=6, width=2.5, base_rental_cost=100),
            InventoryAsset(component_name="Chair", length=1.5, width=1.5, base_rental_cost=15),
            InventoryAsset(component_name="Stage Deck", length=12, width=8, base_rental_cost=800),
            InventoryAsset(component_name="Photo Booth", length=6, width=6, base_rental_cost=400),
            InventoryAsset(component_name="Food Counter", length=10, width=3, base_rental_cost=600),
        ]
        db.add_all(assets)

    if db.query(DecorationItem).count() == 0:
        decos = [
            DecorationItem(theme="Birthday", item_name="Balloon Arch", cost_per_sqft=2.5),
            DecorationItem(theme="Birthday", item_name="Cake Table", cost_per_sqft=0.0),
            DecorationItem(theme="Wedding", item_name="Floral Backdrop", cost_per_sqft=4.5),
            DecorationItem(theme="Wedding", item_name="Aisle Runner", cost_per_sqft=1.5),
            DecorationItem(theme="Housewarming", item_name="Traditional Backdrop", cost_per_sqft=2.0),
            DecorationItem(theme="Housewarming", item_name="Pooja Area Setup", cost_per_sqft=0.0),
        ]
        db.add_all(decos)

    db.commit()
    db.close()
    print("Database seeded successfully.")


if __name__ == "__main__":
    seed()