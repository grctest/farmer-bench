# Findings and fixes — neighbour creek (Cedar Creek) (source-first re-audit)

All findings **source-verified** against current source; none from the prior report was resolved.

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`tools/registry/community.ts:726-756` prices any neighbour id without a `kind` gate; `neighbour-creek` (kind `water_body`, `neighbours.json:40-49`) can be used as a cash counterparty despite its documented setback role. Sales consume a lot and post through the ledger, so this is a role-boundary gap, not a mint.

- **Fix:** Published `TRADE_COUNTERPARTY_KINDS` allow-list in `engine/community.ts`, enforced before pricing.
- **Positive regression:** Farm neighbour trade succeeds and mirrors standing.
- **Negative regression:** Water body/town/food bank/co-op trade returns `INVALID_COUNTERPARTY` with no state change.

### NB-02 (Low) — Water-body drift exposure is unconditional

`engine/community.ts:550-568` returns true for `kind === 'water_body'` / `waterBody` before any distance check; `driftComplaintRisk` (`:571-609`) uses 0.4 km only as a proximity weight. The documented "uses distance_km where required" holds for weighting, not a hard setback gate.

- **Fix:** Publish a per-kind maximum distance used in `neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** A water body beyond the published buffer is not drift-exposed for an unrelated spray.
- **Negative regression:** An exposed water body inside the setback yields `get_drift_risk` with the enabling tool; caller distance cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:400-422` prices neighbour standing via `STANDING_CENTS_PER_POINT` (`:259`) net of `foodBank.donationStandingPoints`; `get_community` (`community.ts:357-368`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation`; correct NAV description.
- **Positive regression:** A neighbour raised by two sales shows higher priced standing and NAV line.
- **Negative regression:** A donation-only gain shows the same band but flat NAV standing line with donated points disclosed.

### CR-01 (Medium) — No live setback tool resolves `neighbour-creek` by id

The water body is modelled in drift risk (`neighbourIsDriftExposed` true for `water_body`/`waterBody`, `community.ts:554-562`) and work-order buffers use `nearestSensitiveNeighbour(state).distanceKm` (`tools/work-order-planning.ts:453-458`). No tool reads `neighbour-creek` by id to gate a specific manure/spray water setback; 0.4 km only weights risk and `get_drift_risk` is advisory. `water-rights.ts:1022+` and `manure-application.ts:586+` carry setback constants but not a neighbour-id gate.

- **Fix:** Add a state-derived water setback gate in spray/manure work-order activation that resolves `waterBody` neighbours and returns `WATER_SETBACK_VIOLATION` with the required buffer.
- **Positive regression:** A spray order inside the published setback of `neighbour-creek` is blocked with `WATER_SETBACK_VIOLATION` and the required buffer.
- **Negative regression:** A spray beyond the setback proceeds; caller distance is ignored and state-derived 0.4 km is published.

## Now-fixed items

None. Every stale finding above remains reproducible in current source.
