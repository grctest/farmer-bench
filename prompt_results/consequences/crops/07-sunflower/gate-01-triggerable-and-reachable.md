# Gate 1 — Triggerable and reachable

A public plant, hive, spray, harvest or store action (or the Night path) must reach each sunflower omission, including pollination and head-rot cases.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field`, `spray_field`, `create_harvest_work_order`, `manage_bees`, `manage_storage` are registered with input schemas; sunflower is a catalog crop id. | `tools/registry.ts#TOOL_REGISTRY`, `catalog/schemas.ts#CROP_IDS`, `catalog/data/crops/sunflower.json` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; sunflower needs no livestock domain, hive tools need an apiary seam. | `tools/registry.ts#availableToolsForState`, `tools/registry.ts#providerVisibleTools` |
| Handler | Planting and harvest work orders are bound or queued; completion settles into `cropStand` and lots. | `tools/registry-work-order-planting.ts`, `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | A late plant changes stand GDD/quality; a missing hive changes `pollinationFactor`; a damp bin sets `wetHoldingHours`. | `engine/phenology.ts#createCropStand`, `engine/bees.ts#pollinationFactor`, `engine/market-system.ts` |
| Scheduler/Night caller | The scheduler binds orders; Night advances stands, drying, shrink and notices. | `engine/tick.ts#runTick`, `engine/market-system.ts`, `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | `field.cropStand`, `field.fieldHistory`, inventory lot `storageQuality`, `state.apiaryContracts`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `plantingWindowDeadlines` names `plant_field`; frost and pollination alerts carry enabling tools. | `tools/work-order-planning.ts#plantingWindowDeadlines`, `engine/observe-alerts.ts` |
| Recovery action | `replantTriggered`/`replantEconomics`, `manage_storage` aeration, `manage_bees` contract. | `engine/timing-curves.ts#replantTriggered`, `engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Unsigned high-oil lot takes the 0.8 spot fallback; IP lot requires filed programme documents. | `engine/timing-curves.ts#contractSettlementMode`, `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | Seed, hive and drying debits post through the ledger and score into NAV. | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Out-of-window planting is reachable: `outsideCatalogWindowWarning` returns a `outside_catalog_window:plant:sunflower` notice and `plantingFrostStandFails` is a seeded failure on the `planting.frost` stream (`tools/work-order-planning.ts#plantingFrostStandFails`).

**MISSING — live head-rot reachability for sunflower:** the only in-season Sclerotinia settlement branch is `crop.id === 'dry_bean'` at `engine/crop-completion-harvest.ts:984`; sunflower reaches shared pathogen pressure only through `engine/crop-quality.ts#rotationPathogenPressure` (`ROTATION_PATHOGEN_HOST_GROUPS.sunflower = 'sclerotinia'`). Recorded as finding F-SF-01.

Verdict: Partially functional. Evidence class: source-verified.
