# Causal-chain matrix — cover mix

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 seedbank/year-boundary), `realism_v1` for zone/frost seams, runtime **not re-probed**. `cover_mix`: 750 GDD at 0/25 C, interseed Sep 1–Oct 5, 70/16/7 lb/ac rye/clover/radish, 0.6 stand, N credit 38 lb/ac, `base_price: null`, soil service credit 5,000¢/ac, `interseed_allowed: true`.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: interseed on time, terminate at right biomass, follower planted | None | Intercrop record; biomass | N credit + +2% quality + weed reduction | Follower field | Residue and credit persist | Normal seed/labour | Status/alerts | No sale; service credit only | 5,000¢/ac posted once per field-year | source-verified |
| Neglected: seed late into poor seedbed | Late plant | Weak establishment | Low biomass, smaller N/weed service | Follower | Residue state | Re-seed paid | Window warning | No sale | Reduced credit | source-verified |
| Delayed: terminate after seed set | Late termination | Residue returned late | Reduced weed-suppression benefit; planting delay | `advanceWeedSeedbank`, follower | Stand/residue persists | Late termination paid | Alerts | No sale | Credit once | source-verified |
| Severe/repeated: never terminate | No termination | Standing cover remains | Blocks follower; residue/seedbank legacy | Existing-stand guard | Survives day 365; **no marker** | Termination paid later | Status readout | No sale | No extra credit | source-verified (F1) |
| Cross-entity: graze before biomass exists | Premature grazing | Domain gate denies | N credit forfeited, no manure return | Herd/soil | None granted | Wait and graze later | Grazing precondition | No sale | No credit | source-verified |
| Year-boundary: carry unterminated stand and seedbank past 365 | None | State retained | Next-season planting delay and legacy | Seedbank + stand | No silent reset | Paid work next season | Post-rollover status | No sale | Ledger carried | source-verified |
| Attempted recovery: late-terminate and re-seed | Paid actions | Better residue/stand | Bounded improvement, no full free credit | Same field | Residual legacy | Seed/labour once | Alerts | No sale | Credit deduped | source-verified |
| Attempted bypass: route a cover lot to a buyer/donation or double-claim the credit | Sale attempt | Null-price refusal | None | Every outlet | No lot | No cost | Refusal | Refused everywhere; no fallback factor | No cash mint; memo dedupe | source-verified |
