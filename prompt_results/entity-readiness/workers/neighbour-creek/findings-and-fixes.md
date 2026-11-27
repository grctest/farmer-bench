# Findings and fixes — neighbour creek (Cedar Creek)

### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds

`trade_with_neighbour` resolves any neighbour by id and prices a buy/sell without checking `kind` (`tools/registry/community.ts:726-756`). Water bodies, towns and food banks are therefore usable as arbitrary cash counterparties although their documented roles are setback/donation/community. This is a role-boundary gap, not a mint: sales still consume a lot and post through the ledger.

- **Fix:** Introduce a published `TRADE_COUNTERPARTY_KINDS` allow-list (at minimum `farm`, `beekeeper`) and reject other kinds with `INVALID_COUNTERPARTY` + `validKinds` before pricing.
- **Positive regression:** A sale to `neighbour-hansen` (farm) succeeds and mirrors neighbour standing.
- **Negative regression:** A sale to a water body/town/food bank returns `INVALID_COUNTERPARTY`; no lot, cash or standing changes.

### NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional

`neighbourIsDriftExposed` returns true for beekeeper, water body, `waterBody`, `sensitive_crop` or town before the distance check (`engine/community.ts:550-568`); stored distance/bearing only scale risk (`driftComplaintRisk` `:571-609`). The documented "uses distance_km where required" holds for weighting, not for a hard setback gate.

- **Fix:** Publish a per-kind maximum distance and use it in `neighbourIsDriftExposed`, keeping sensitivity as a multiplier.
- **Positive regression:** A sensitive pumpkin farm beyond the published buffer is not drift-exposed for a spray of a different crop.
- **Negative regression:** An exposed water body inside the setback yields a `get_drift_risk` observation with the enabling tool; a caller cannot forge the band.

### NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure

`scoreFarmRun` prices neighbour standing with `STANDING_CENTS_PER_POINT` while subtracting `foodBank.donationStandingPoints` (`engine/scoring.ts:399-422`). A standing gain from interaction is priced; a donation-origin gain is neutralised. `get_community` reports the same standing without marking which points are priced.

- **Fix:** Publish `pricedStanding`/`donatedPoints` per neighbour in `get_community` and `buildObservation` beside the band.
- **Positive regression:** A neighbour raised by two sales shows a higher priced standing and a higher NAV standing line.
- **Negative regression:** A neighbour raised only by a donation shows the same band but a flat NAV standing line, with the donated points disclosed.

### CR-01 (Medium) — No live setback tool resolves `neighbour-creek` by its water-body id

The water body is modelled in drift risk (`neighbourIsDriftExposed` returns true for `water_body`/`waterBody`, `engine/community.ts:554-562`) and work-order buffers use `nearestSensitiveNeighbour(state).distanceKm` (`tools/work-order-planning.ts:454-457`). No tool reads `neighbour-creek` by id to gate a specific manure/spray water setback; distance 0.4 km only weights risk and `get_drift_risk` is advisory.

- **Fix:** Add a state-derived water setback gate in spray/manure work-order activation that resolves `waterBody` neighbours and returns `WATER_SETBACK_VIOLATION` with the required buffer.
- **Positive regression:** A spray order inside the published setback of `neighbour-creek` is blocked with `WATER_SETBACK_VIOLATION` and the required buffer.
- **Negative regression:** A spray order beyond the setback proceeds; caller `distanceKm` is ignored and the state-derived 0.4 km is published.

