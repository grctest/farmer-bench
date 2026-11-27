# Findings and fixes — neighbour town (Milltown)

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

### TO-01 (Medium) — Town donation eligibility is kind-based; the 2.5 km distance is not used by a town-facing gate

`neighbour-town` is eligible for donations because `DONATION_COUNTERPARTY_KINDS` includes `town` (`engine/community.ts:88-91`), and `counterpartyKindForNeighbour` returns `community` (`:99-106`). The stored 2.5 km south distance is published in `get_community` and used only by generic drift weighting (`neighbourIsDriftExposed` returns true for towns unconditionally, `:554-562`). No tool resolves the town id for a donation/setback gate.

- **Fix:** Publish a town-facing distance/buffer rule and resolve `neighbour-town` (or all `kind==="town"`) in the relevant donation/trade gate; keep kind as the eligibility authority.
- **Positive regression:** A donation to `neighbour-town` is accepted under the published kind and distance rule, and `get_community` shows the 2.5 km placement.
- **Negative regression:** A call that tries to trade grain with the town for cash is rejected with `INVALID_COUNTERPARTY` when towns are excluded from the trade allow-list.

