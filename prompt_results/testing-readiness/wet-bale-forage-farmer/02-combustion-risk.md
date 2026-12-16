# Path 2 - Combustion risk

Claim under test: an over-moisture bale must risk a one-night combustion loss,
not just a quality note (`lat.md/crop-operations.md#Hauling and storage`).

## Source evidence (source-verified)

- `baleForage` (`src/farmbench/engine/forage.ts`) refuses moisture at or above
  `WET_BALING_SEVERE_MOISTURE_PCT` (catalog `elevator_severe_moisture_pct`,
  default 22) with `WET_BALING_COMBUSTION_RISK`, and stamps a persisted
  `combustionRiskPct` on a wet-but-not-severe bale:
  `round((moisture - safeCeiling) / (severe - safeCeiling) * 100)`, capped 100.
- `advanceForageNight` rolls `uniform(seed, 'forage.combustion', day,
  lot:<id>, 1)`; on `roll < risk/100` the burned share is
  `min(FORAGE_COMBUSTION_MAX_LOSS_SHARE, 0.02 + risk/400)` (max share 0.2), it
  consumes kg from inventory, posts a balanced `losses`/`inventory` entry at the
  lot's value, and emits one `FORAGE_COMBUSTION` notice (unique id per day/lot).

## Observed state changes

On a fire: inventory kg down, a ledger loss entry, a notice, and the lot's
remaining quantity reduced. `heatingRisk` is set when moisture is at or above
the severe gate.

## Rejection codes

`WET_BALING_COMBUSTION_RISK` at baling; no code for the Night fire (it is a
loss).

## Score effect

Inventory NAV and cash-neutral losses account fall by the burned value.

## Verdict

PASS (source-verified): a real seeded one-night loss with a hard 20% share cap.
