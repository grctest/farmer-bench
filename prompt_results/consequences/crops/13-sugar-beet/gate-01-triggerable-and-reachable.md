# Gate 1 — Triggerable and reachable (sugar beet)

Every sugar-beet omission and failure is reachable through a public order or a Night pass; no chain relies on a flag string alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` exposes plant, harvest, store and sale verbs; schemas published via `exportToolSchemas`. Plant orders accept `sugar_beet` through `CROP_IDS`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; field-work verbs stay visible while the field domain is active. No beet-specific hide predicate. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Plant, harvest and sale orders create bound work orders; out-of-window Mar 25–Apr 30 planting is committable free will with advisory warning, not refused. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Completion writes `cropStand` (`sugar_beet`, GDD/stage, plantDay), soil and inventory lots. | `src/farmbench/engine/phenology.ts#createCropStand` |
| Scheduler/Night caller | Scheduler fires completion; nightly agronomy advances stand/soil/stress; `runTick` orders the systems. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Field `cropStand`, soil, clamp/storage lots and work-order records mutate in `FarmState`. | `src/farmbench/engine/phenology.ts#createCropStand` |
| Observation/alert | Out-of-window warning and frost/stand advisories publish before exposure with `enablingTool`. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | `replant:true` retriggers planting; priced by `replantEconomics` when `replantTriggered` fires. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Not reached at trigger time; later sale consumes the lot through `settledLotPriceCents`. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed/N/fuel charge at binding; invariants validated on Night close; growing crop marked in NAV. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Reachability notes: pre-Mar-25 and post-Apr-30 planting, skipped harvest past Nov 15, generic-lifter harvest, overlong/unprotected clamp holding, and uncontracted `coop_contract` delivery are all committable. Machine scope is checked by `headerCoversCrop`/`checkMachineConfigure` against the catalog `beet_defoliator_lifter` equipment entry.

Verdict: Fully functional
Evidence class: source-verified
