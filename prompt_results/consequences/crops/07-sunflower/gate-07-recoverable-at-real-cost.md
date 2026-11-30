# Gate 07 — Recoverable at real cost (sunflower)

Gate statement: Replant, hive booking, corrective spray, drying/aeration, and disposal are reachable, bounded, charged once, with residual damage.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Replant/spray/hive/dry/dispose orders reachable | Recovery work-order tools |
| Registration | Recovery tools registered | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Replant only below stand floor | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Handler | Completion applies bounded recovery | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Fungicide removes only efficacy share | `sclerotiniaDiseasePressure` + treatment efficacy branch |
| Scheduler/Night caller | Aeration equilibrium bounds recovery | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` |
| Persisted state | Residual grade/stand loss persists | Lot + stand persisted state |
| Observation/alert | Options disclosed with cost | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Bin entry gated before spend | `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Ledger/settlement | Charged once; no free restore | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — paid, bounded, once-only recovery.
Evidence class: source-verified.
