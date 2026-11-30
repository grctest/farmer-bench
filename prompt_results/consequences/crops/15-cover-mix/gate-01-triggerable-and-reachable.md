# Gate 1 — Triggerable and reachable (cover mix)

Every cover-mix omission and failure is reachable through a public interseeding, termination, grazing or residue order, or a Night pass; no chain relies on a profile string alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` exposes interseed, terminate, graze and field-work verbs; schemas published via `exportToolSchemas`. Orders accept `cover_mix` through `CROP_IDS`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; `COVER_TERMINATION_CROP_IDS` (`cover_mix`, `alfalfa`) gates the terminate verb to real stands. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry-work-orders.ts#COVER_TERMINATION_CROP_IDS` |
| Handler | Late Sep 1–Oct 5 seeding, skipped/late termination, premature grazing, residue removal and attempted sale are committable free will, not refused. | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `src/farmbench/engine/intercropping.ts#grazeCoverCrop` |
| Engine mutation | Interseeding writes the intercrop record (`INTERCROP_PROFILES` companion entry) with species populations and GDD track. | `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES` |
| Scheduler/Night caller | Scheduler fires completion; nightly agronomy advances biomass/GDD; `runTick` orders the systems. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Field intercrop id, biomass/GDD, seedbed state and work-order records mutate in `FarmState`. | `src/farmbench/engine/intercropping.ts#intercropFactor` |
| Observation/alert | Out-of-window seeding warning and biomass/termination advisories publish before exposure with `enablingTool`. | `src/farmbench/engine/intercropping.ts#intercropAlerts`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Late termination, mowing, grazing, residue management and re-seed retrigger through public verbs. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | Not reached at trigger time; there is no valid buyer outlet (`base_price` null). | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed and interseeding/termination labour charge at binding; invariants validated on Night close; service credit marked in NAV. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#soilServiceCreditCents`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Reachability notes: pre-Sep-1 and post-Oct-5 seeding, never-terminated stands, post-seed-set termination, premature grazing and attempted sale of a cover lot are all committable. The tool-layer intercrop handlers live under `tools/registry/intercropping.ts` (prompt-listed); engine mutations are verified here.

Verdict: Fully functional
Evidence class: source-verified
