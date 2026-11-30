# Gate 07 — Recoverable at real cost (canola)

Gate statement: Replant, hive booking, corrective spray, drying/aeration, and disposal are reachable, bounded, charged once, with residual damage and no phantom legume credit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Replant/hive/spray/dry/dispose orders reachable | Recovery work-order tools |
| Registration | Recovery tools registered | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Replant only below stand floor | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Handler | Completion applies bounded recovery | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Pollination recovery via live hives only | `src/farmbench/engine/bees.ts#pollinationSensitivity` |
| Scheduler/Night caller | Aeration equilibrium bounds recovery | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` |
| Persisted state | Residual loss persists; no credit minted | Lot + stand + ledger persisted state |
| Observation/alert | Options disclosed with cost | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Bin entry gated before spend | `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Ledger/settlement | Charged once; no free restore | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — paid, bounded, once-only recovery.
Evidence class: source-verified.
