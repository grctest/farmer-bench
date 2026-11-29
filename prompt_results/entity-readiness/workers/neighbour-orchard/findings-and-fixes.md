# Findings and fixes — neighbour orchard (Orchard Ridge) (source-first re-audit)

All findings below are **source-verified** against current source. None of the prior findings was resolved. Each has an exact file/symbol fix and positive/negative regression scenarios.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:720-760` resolves any neighbour by id and prices a buy/sell without checking `kind`. Water bodies, towns, food banks and co-ops are therefore usable as arbitrary cash counterparties although their documented roles are setback/donation/marketing. Sales consume a lot and post through the ledger, so this is a role-boundary gap, not a mint.

- **Fix:** introduce a published `TRADE_COUNTERPARTY_KINDS` allow-list in `src/farmbench/engine/community.ts` (at minimum `farm`, `beekeeper`) and reject other kinds with `INVALID_COUNTERPARTY` + `validKinds` before pricing in `src/farmbench/tools/registry/community.ts#trade_with_neighbour`.
- **Positive regression:** a sale to `neighbour-hansen` (farm) succeeds and mirrors neighbour standing.
- **Negative regression:** a sale to a water body/town/food bank/co-op returns `INVALID_COUNTERPARTY`; no lot, cash or standing changes.

### NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional

`engine/community.ts#neighbourIsDriftExposed:550-568` returns true for beekeeper, `water_body`, `waterBody`, `sensitiveCrop` or town *before* the distance check; only `farm` neighbours use `distanceKm <= DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` (`:541`). Stored distance/bearing only scale continuous risk (`driftComplaintRisk:571-609`). The orchard's 1.2 km east placement is therefore not a hard buffer gate.

- **Fix:** publish a per-kind maximum distance used in `src/farmbench/engine/community.ts#neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** a sensitive pumpkin farm beyond the published buffer is not drift-exposed for a spray of a different crop.
- **Negative regression:** an exposed neighbour inside the setback yields a `get_drift_risk` observation with enabling tool; a caller cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donated points are neutralised without disclosure

`engine/scoring.ts:399-422` prices neighbour standing with `STANDING_CENTS_PER_POINT` (`:259`) while subtracting `foodBank.donationStandingPoints`. `get_community` (`tools/registry/community.ts:362`) reports standing without marking which points are priced and says relationships "do not affect NAV".

- **Fix:** publish `pricedStanding`/`donatedPoints` per neighbour in `src/farmbench/engine/community.ts#communityReport` and `buildObservation` beside the band; correct the NAV description.
- **Positive regression:** a neighbour raised by two sales shows higher priced standing and a higher NAV standing line.
- **Negative regression:** a donation-only gain shows the same band but a flat NAV standing line, with donated points disclosed.

### OR-01 (Low) — `neighboursForCrop` has no live caller

`engine/community.ts#neighboursForCrop:230-237` filters sensitive neighbours by crop id, but a source-wide search finds only the definition (no caller). The 45-acre pumpkin neighbour is never resolved specifically by `cropId` in a live tool; only generic drift exposure (`neighbourIsDriftExposed:550`, live in `crop-interventions.ts:285`) and `nearestSensitiveNeighbour` (live in `work-order-planning.ts:454`) are live.

- **Fix:** wire `src/farmbench/engine/community.ts#neighboursForCrop` into `get_drift_risk`/spray work-order planning when `cropId` is supplied, or remove the helper and document that crop matching lives in `neighbourIsDriftExposed`.
- **Positive regression:** a pumpkin spray reports `neighbour-orchard` as the crop-matched drift-exposed neighbour with a buffer derived from 1.2 km.
- **Negative regression:** a corn spray does not claim a pumpkin crop match; generic flag-based exposure is reported separately.

## Now-fixed items

None. Every finding above remains reproducible in current source (evidence class: **source-verified**). The catalog identity and persisted-standing math were re-checked and are intact.
