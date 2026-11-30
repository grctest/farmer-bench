# Gate 08 — Valued and refused correctly — winter_wheat

Gate statement: grain and straw outlets consume the same persisted grade, moisture, DON, and safety truth; no caller label upgrades a lot or mints a phantom byproduct.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Spot/contract/donation/feed grain outlets plus straw sale channel |
| Registration/availability predicate | Channel `crop_ids` gating; straw lots carry `productId=straw-bedding` from harvest settlement only |
| Handler | Sale call sites into `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; tickets `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Engine mutation | None at sale; caller price/grade keys ignored; failed stands produce no straw lot |
| Scheduler/Night caller | Night downgrade only (`advanceWetHoldingClocks`, DON overlay) |
| Persisted state | Single grain grade (`#effectiveGradeForLot`); DON via `#donAdjustedMycotoxinRisk`; straw-lot existence only from a real harvest |
| Observation/alert | Tickets quote graded grain value and real straw inventory |
| Recovery action | Pre-sale drying changes persisted moisture first; labels cannot rescue DON/sample grade |
| Buyer/disposal gate | Sample/DON-suspect refusal or discount at every outlet; contract fallback `#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Grain + at-most-one straw lot settle once; second sale of either is rejected (no double cash) |

Verdict: Pass
Evidence class: source-verified.
