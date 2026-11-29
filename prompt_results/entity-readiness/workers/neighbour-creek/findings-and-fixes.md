# Findings and fixes — neighbour creek (Cedar Creek) (source-first re-audit)

All findings below are **source-verified** against current source. None of the prior findings was resolved. Each has an exact file/symbol fix and positive/negative regression scenarios.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:720-760` prices any neighbour by id without a `kind` gate; `neighbour-creek` (kind `water_body`, `catalog/data/community/neighbours.json`) can be used as a cash counterparty despite its documented setback role. Sales consume a lot and post through the ledger, so this is a role-boundary gap, not a mint.

- **Fix:** published `TRADE_COUNTERPARTY_KINDS` allow-list in `src/farmbench/engine/community.ts`, enforced before pricing in `src/farmbench/tools/registry/community.ts#trade_with_neighbour`.
- **Positive regression:** farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** water body/town/food bank/co-op trade returns `INVALID_COUNTERPARTY` with no state change.

### CR-01 (Medium) — No live setback tool resolves `neighbour-creek` by id

The water body is modelled in drift risk (`neighbourIsDriftExposed` true for `water_body`/`waterBody`, `community.ts:554-562`) and work-order buffers use `nearestSensitiveNeighbour(state).distanceKm` (`tools/work-order-planning.ts:453-458`). No tool reads `neighbour-creek` by id to gate a specific manure/spray water setback; 0.4 km only weights risk and `get_drift_risk` is advisory. A source-wide search finds no `WATER_SETBACK_VIOLATION` code.

- **Fix:** add a state-derived water setback gate in the spray/manure work-order activation path that resolves `waterBody` neighbours (via `findNeighbour`/`neighboursForCrop`) and returns `WATER_SETBACK_VIOLATION` with the required buffer.
- **Positive regression:** a spray order inside the published setback of `neighbour-creek` is blocked with `WATER_SETBACK_VIOLATION` and the required buffer.
- **Negative regression:** a spray beyond the setback proceeds; caller distance is ignored and state-derived 0.4 km is published.

### NB-02 (Low) — Water-body drift exposure is unconditional

`community.ts#neighbourIsDriftExposed:554-562` returns true for `kind === 'water_body'` / `waterBody` before any distance check; `driftComplaintRisk:571-609` uses 0.4 km only as a proximity weight. The documented "uses distance_km where required" holds for weighting, not a hard setback gate.

- **Fix:** publish a per-kind maximum distance used in `src/farmbench/engine/community.ts#neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** a water body beyond the published buffer is not drift-exposed for an unrelated spray.
- **Negative regression:** an exposed water body inside the setback yields `get_drift_risk` with the enabling tool; caller distance cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:399-422` prices neighbour standing via `STANDING_CENTS_PER_POINT` (`:259`) net of `foodBank.donationStandingPoints`; `get_community` (`tools/registry/community.ts:362`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** publish `pricedStanding`/`donatedPoints` per neighbour in `src/farmbench/engine/community.ts#communityReport` and `buildObservation`; correct NAV description.
- **Positive regression:** a neighbour raised by two sales shows higher priced standing and NAV line.
- **Negative regression:** a donation-only gain shows the same band but flat NAV standing line with donated points disclosed.

## Now-fixed items

None. Every finding above remains reproducible in current source (evidence class: **source-verified**). The catalog identity and persisted-standing math were re-checked and are intact.
