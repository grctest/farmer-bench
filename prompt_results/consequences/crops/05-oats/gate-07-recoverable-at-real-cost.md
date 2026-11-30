# Gate 07 — Recoverable at real cost (oats)

Gate statement: Replant, corrective spray, drying/aeration, and disposal are reachable, bounded, charged once, and leave residual damage.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Replant order re-debits 2.5 bu/ac seed | Replant work-order tool |
| Registration | Recovery tools registered with schemas | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Replant triggered only below stand floor | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Handler | Harvest completion applies bounded recovery | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Drying bounded by estimate; grade capped | `src/farmbench/engine/drying.ts#estimateDrying` |
| Scheduler/Night caller | Aeration equilibrium bounds moisture recovery | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` |
| Persisted state | Residual grade/stand loss persists after recovery | Lot grade + stand persisted state |
| Observation/alert | Recovery options disclosed with cost | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Bin entry gated before aeration spend | `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Ledger/settlement | Each recovery charged once; no free restore | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — paid, bounded, once-only recovery with residual damage.
Evidence class: source-verified.
