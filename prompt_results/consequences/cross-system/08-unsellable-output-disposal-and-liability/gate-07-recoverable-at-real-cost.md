# Gate 07 — Recoverable at real cost

Render/compost/bury, test/regrade, removal and compliance are reachable, bounded and charged
once; none turns unsound output into premium value.

| Recovery | Cost/effect | Evidence |
|---|---|---|
| Dispose refused lot | flat `LOT_DISPOSAL_COST_CENTS`, once-keyed, removes lot | source-verified `food-safety.ts:660-720` |
| Dispose contaminated eggs | `CONTAMINATED_EGG_DISPOSAL_COST_CENTS` = 2500, once-keyed | source-verified `food-safety.ts:727-769` |
| Render/compost/bury dead stock | paid method choice | source-verified `predation.ts:531` |
| Test / sample | lab fee, persisted result | source-verified `food-safety.ts#sample_lot` path |
| Waste compliance | duty cost + capped accrual | source-verified `waste-system.ts:172-309` |
| Insurance claim | capped indemnity, once per key | source-verified `non-crop-insurance.ts:120`, `insurance-engine.ts:425` |

No recovery path credits a cash sale on a condemned lot. Verdict: **pass** (source-verified).
