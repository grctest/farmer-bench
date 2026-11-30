# Gate 02 — Immediate and stateful (sunflower)

Gate statement: The first material effect of each sunflower omission changes persisted stand, pollination, field/pest, work-order, or pound-lot state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Late plant persists frost-risk stand | Planting work-order handler |
| Registration | Planting tool registered | `src/farmbench/tools/registry-work-order-planting.ts` |
| Availability predicate | Frost-fail predicate evaluated | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Handler | Harvest completion persists disease/pressure state | `src/farmbench/engine/crop-completion-harvest.ts` sclerotinia branch |
| Engine mutation | Pollination sensitivity gates yield response | `src/farmbench/engine/bees.ts#pollinationSensitivity` |
| Scheduler/Night caller | Bird damage accrues past maturity unless netted | `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` |
| Persisted state | Pound lot `cropId = sunflower` persisted | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Observation/alert | First head-rot/pollination readout | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Fungicide/hive/nets change persisted state | Spray/apiary/wildlife-control tools |
| Ledger/settlement | Seed/hive costs post | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — first effects persisted in pounds.
Evidence class: source-verified.
