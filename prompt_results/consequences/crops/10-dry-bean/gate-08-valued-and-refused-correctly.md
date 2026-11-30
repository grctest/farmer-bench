# Gate 08 — Valued and refused correctly (dry bean)

Gate statement: every elevator, coop and food-hub outlet consumes the same moisture, grade and safety truth with no caller-label upgrade.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale schema carries lot id, not free grade label | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Contract-gated crops require contract mode | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_GATED_CROPS` |
| Handler | Sale handler resolves persisted lot | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Effective grade from mycotoxin risk overrides caller claim | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` |
| Scheduler/Night caller | Stored-quality advance already downgraded lot before sale | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Lot grade, moisture, contamination persist | Inventory lot state |
| Observation/alert | Pre-sale risk view warns of sample/refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Lawful fallback priced at 0.8 factor, not premium | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents` |
| Buyer/disposal gate | Discounts then settlement ticket at every outlet | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents` |
| Ledger/NAV settlement | Ticket posts cash/receivable once | Settlement ticket path |
| Gap | Wet 22% severe gate and splits/foreign-material dock lack bean-specific refusal table | MISSING — `dry_bean` 22% and splits/FM buyer refusal matrix |

Verdict: Partially functional
Evidence class: source-verified
