# Gate 1 — Triggerable and reachable (alfalfa)

Every alfalfa omission and failure is reachable through a public order or a Night pass; no chain relies on a flag string alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` exposes seed, cut, bale, terminate and sale verbs; schemas published via `exportToolSchemas`. Seed orders accept `alfalfa` through `CROP_IDS`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; forage verbs stay visible while the field domain is active. No alfalfa-specific hide predicate. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Late Aug 10–Sep 10 seeding, skipped/late cuts, rain-exposed windrows and wet bales are committable free will, not refused. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Completion writes the perennial stand (`alfalfa`, age, establishment) and cutting lots. | `src/farmbench/engine/phenology.ts#createCropStand` |
| Scheduler/Night caller | Scheduler fires completion; nightly agronomy advances stand/soil/stress; `runTick` orders the systems. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Field stand (age, establishment, cut history), hay lots and work-order records mutate in `FarmState`. | `src/farmbench/engine/phenology.ts#createCropStand` |
| Observation/alert | Out-of-window seeding warning and winterkill/cut advisories publish before exposure with `enablingTool`. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-seed retriggers establishment; priced when `replantTriggered` fires. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Not reached at trigger time; later sale consumes each cutting lot through `settledLotPriceCents`. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed/cutting/baling charge at binding; invariants validated on Night close; stand value marked in NAV via `perennialStandValueCents`. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` |

Reachability notes: pre-Aug-10 and post-Sep-10 seeding, omitted mature cuttings, late cuts, rain-on-windrow, above-22% bales, repeated cutting pressure and generic-combine misuse are all committable. Cutting binds through the forage loop (`forage.ts`) and the catalog `forage_cutter` entry.

Verdict: Fully functional
Evidence class: source-verified
