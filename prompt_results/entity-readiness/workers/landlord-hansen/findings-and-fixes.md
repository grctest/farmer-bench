# Findings and fixes — landlord Hansen (named lessor)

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

### LH-01 (High) — Landlord-hansen standing drives leases/NAV but not negotiation opening

`landlord-hansen` is a real catalogued lessor (`catalog/data/community/landlords.json`, `NAMED_LANDLORD_ID` at `engine/lease-shared.ts:11`) stamped into the opening lease (`engine/scenario.ts:375`). `landlordReputationKey` resolves it for lease renewal (`engine/lease-engine.ts:1221`), rent renegotiation (`tools/registry/community.ts:1468`) and NAV (`engine/scoring.ts:426`), and `counterpartyKind` classifies it as `landlord` (`engine/negotiation.ts:51-56`). But `open_negotiation` reads the generic `COUNTERPARTY.landlord` score (`tools/registry/advanced-systems.ts:384`), so standing earned by the named lessor does not price the negotiation. This is LD-01 restated for the named entity.

- **Fix:** Resolve `open_negotiation` relationship score via `landlordReputationKey(state, subjectId)` and publish the resolved key in status.
- **Positive regression:** After named-lessor standing rises to 60, a new negotiation reports `relationshipScore=60` and a shifted relationship factor.
- **Negative regression:** With no lease history the named key resolves to neutral 50, is reported explicitly, and never silently switches to the generic key mid-session.

### LH-02 (Medium) — Clawback for the named lease is cash-capped and coarsely triggered

Conservation breaches on the named lease post through `applyLeaseClawback` (`engine/lease-engine.ts:1297-1359`) but are capped by current cash (`:1315-1319`) and triggered by any standing crop on the enrolled parcel (`engine/finance/transfers-night.ts:317-323`), not by the persisted restriction code.

- **Fix:** Post the full clawback to `accounts_payable` when cash is short and trigger from `conservationRestriction.code` plus the current field crop.
- **Positive regression:** A breach posts a full, balanced clawback and `LEASE_CLARITY_BREACH` notice tied to the named lease id.
- **Negative regression:** A zero-cash breach leaves a payable obligation (not a silent no-op); a conforming cover crop posts no clawback.

