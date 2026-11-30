# Gate 1 — Triggerable and reachable

Public planting, harvest, storage and sale paths must reach late planting, frost, skipped harvest, chilling and buyer refusal; profile strings alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` with `cropId='pumpkin'`, hand-pick harvest work order, `hold_produce` conditions, `manage_bees`, sale tools | `tools/registry.ts#TOOL_REGISTRY`, `catalog/schemas.ts#CROP_IDS`, `tools/registry/storage.ts#hold_produce` |
| Registration/availability predicate | Field tools gated by phase/domain; `hold_produce` requires an existing lot; apiary tools need an apiary seam | `tools/registry.ts#availableToolsForState`, `tools/registry.ts#providerVisibleTools` |
| Handler | Plant completion opens the stand; harvest completion mints produce lots; `hold_produce` persists T/RH | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Late planting changes `calibratedPlantingYieldFactor`; cold soil fails `soilTemperatureGate`; holding prices rot/chill | `engine/timing-curves.ts#calibratedPlantingYieldFactor`, `engine/timing-curves.ts#soilTemperatureGate`, `engine/crop-quality.ts#produceHoldingLoss` |
| Scheduler/Night caller | Night advances stands, frost injury, holding decay and shrink notices | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | `field.cropStand`, holding lot `storageQuality` with recorded T/RH, `apiaryContracts` | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `plantingWindowDeadlines`, frost alerts, pollination opportunity, postharvest shelf-life alerts | `tools/work-order-planning.ts#plantingWindowDeadlines`, `engine/observe-alerts.ts#postharvestAlerts` |
| Recovery action | `replantTriggered`/`replantEconomics`, re-hand-pick, re-cool correction, feed/compost diversion | `engine/timing-curves.ts#replantTriggered`, `engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Unsigned pumpkin refused at sale (`no_contract`); `fresh_pumpkin` needs three filed documents | `engine/market-sale-paths.ts#contractSaleRefusal`, `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Ledger/NAV settlement | Seed, hand-labour, holding and freight debits post once through the ledger into NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Every omission is reachable through a registered public action: early/late planting through `plant_field` (May 10–Jun 10, optimum May 15–30), frost exposure through Night weather on a standing stand, skipped harvest by omitting the Oct 1–20 hand-pick order, chilling by recording sub-10 C conditions via `hold_produce`, and refusal by selling unsigned or undocumented lots.

Verdict: Fully functional. Evidence class: source-verified.
