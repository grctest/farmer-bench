# Findings and fixes — neighbour orchard (Orchard Ridge) (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:726-756` resolves any neighbour by id and prices a buy/sell without checking `kind`. Water bodies, towns, food banks and co-ops are therefore usable as arbitrary cash counterparties although their documented roles are setback/donation/marketing. Sales still consume a lot and post through the ledger, so this is a role-boundary gap, not a mint.

- **Fix:** Introduce a published `TRADE_COUNTERPARTY_KINDS` allow-list (at minimum `farm`, `beekeeper`) and reject other kinds with `INVALID_COUNTERPARTY` + `validKinds` before pricing.
- **Positive regression:** A sale to `neighbour-hansen` (farm) succeeds and mirrors neighbour standing.
- **Negative regression:** A sale to a water body/town/food bank/co-op returns `INVALID_COUNTERPARTY`; no lot, cash or standing changes.

### NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional

`engine/community.ts:550-568`: `neighbourIsDriftExposed` returns true for beekeeper, water body, `waterBody`, `sensitive_crop` or town *before* the distance check; only `farm` neighbours use `distanceKm <= DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` (`:541`). Stored distance/bearing only scale continuous risk (`driftComplaintRisk`, `:571-609`). The orchard's 1.2 km east placement is therefore not a hard buffer gate.

- **Fix:** Publish a per-kind maximum distance used in `neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** A sensitive pumpkin farm beyond the published buffer is not drift-exposed for a spray of a different crop.
- **Negative regression:** An exposed neighbour inside the setback yields a `get_drift_risk` observation with enabling tool; a caller cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure

`engine/scoring.ts:400-422` prices neighbour standing with `STANDING_CENTS_PER_POINT` (`:259`) while subtracting `foodBank.donationStandingPoints`. `get_community` (`community.ts:357-368`) reports the same standing without marking which points are priced, and says relationships "do not affect NAV".

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation` beside the band; correct the NAV description.
- **Positive regression:** A neighbour raised by two sales shows higher priced standing and a higher NAV standing line.
- **Negative regression:** A donation-only gain shows the same band but a flat NAV standing line, with donated points disclosed.

### OR-01 (Low) — `neighboursForCrop` has no live caller

`engine/community.ts:230-237` filters sensitive neighbours by crop id, but a source-wide search finds no caller. The 45-acre pumpkin neighbour is never resolved specifically by `cropId` in a live tool; only generic drift exposure (`neighbourIsDriftExposed` at `:550`, live in `crop-interventions.ts:285`) and `nearestSensitiveNeighbour` (`work-order-planning.ts:454`) are live.

- **Fix:** Wire `neighboursForCrop` into `get_drift_risk`/spray work-order planning when `cropId` is supplied, or remove the helper and document that crop matching lives in `neighbourIsDriftExposed`.
- **Positive regression:** A pumpkin spray reports `neighbour-orchard` as the crop-matched drift-exposed neighbour with a buffer derived from 1.2 km.
- **Negative regression:** A corn spray does not claim a pumpkin crop match; generic flag-based exposure is reported separately.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
