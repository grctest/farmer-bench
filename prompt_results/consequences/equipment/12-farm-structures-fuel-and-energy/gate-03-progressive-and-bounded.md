# Gate 3 - Progressive and bounded

Decay, write-down, spoilage, reserve draw, outage and debt worsen under explicit
clamps and integer settlement.

## Bounded curves (source-verified)

- Storm damage capped at `MAX_STORM_STRUCTURE_DAMAGE_PCT` (40) and flood at
  `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`; condition floors at 0.
- `failedStorageSpoilageFactor` adds bounded steps (0.25 each) capped.
- Fuel reserve floor `FUEL_TANK_RESERVE_L` (5 L); leak litres and settlement bounded
  by tank content.
- Outage days capped at `MAX_OUTAGE_DAYS` (30); generator fuel exhaustion notice.
- Protected-structure energy is a fixed nightly cents per kind.
- Structure wear is a bounded monthly step; repair gain capped per call.
- Deferred upkeep debt is time-weighted with a yearly cap.

## Verdict

Progressive and bounded. One silent path (F2).
