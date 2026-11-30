# Gate 7 — Recoverable at real cost

Replant, corrective spray, drying/aeration and disposal for canola must be reachable, bounded and charged once, with residual damage and no phantom legume credit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` (replant), `spray_field`, `manage_storage` aeration/drying, disposal via sale/donation/crush paths | `tools/registry.ts#TOOL_REGISTRY`, `catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | Replant fires only below the 270,000 plants/acre emergence floor; spray needs a registered operation | `engine/timing-curves.ts#replantTriggered`, `engine/timing-curves.ts#replantEconomics` |
| Handler | Completion posts the 0.65 stand haircut into realised yield; replant target published per acre | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `catalog/seed-populations.ts#seedPopulationForCrop` |
| Engine mutation | Bounded paid effect leaves residual stand/crust loss; no free full-value restoration | `engine/timing-curves.ts#calibratedPlantingYieldFactor`, `engine/timing-curves.ts#crustingEmergenceLossFraction` |
| Scheduler/Night caller | Night drying/shrink pass charges drying and degrades wet lots | `engine/tick.ts#runTick`, `engine/market-system.ts`, `engine/drying.ts#estimateDrying` |
| Persisted state | `field.cropStand`, replant debt in ledger, lot `storageQuality` after aeration | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | Crust/frost and pollination alerts name the paid recovery and its enabling tool | `tools/work-order-planning.ts#plantingWindowDeadlines`, `engine/observe-alerts.ts` |
| Recovery action | Replant at real seed cost, hive booking, drying/aeration fees; each posts once | `engine/timing-curves.ts#replantEconomics`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Damaged lots route to spot/commodity or failed-lot price, never the `canola_oil` premium | `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | Seed, N (no credit), hive, fuel and drying debits post once through the ledger into NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Paid recovery is live and bounded: replant re-opens the stand at a charged seed cost with the 0.65 `typical_final_stand_fraction` still applied, and no recovery path banks a legume N credit (`legumeNCreditForCrop('canola')` is absent from `LEGUME_N_CREDIT_LB_AC`, and `rotationQualityCreditEligibleSuccessor('canola')` is false).

**MISSING — no paid pod-shatter salvage:** there is no re-harvest, desiccation-timing or shatter-recovery action that changes a shattered outcome; only generic replant/spray/dry levers exist. F-CA-01.

Verdict: Partially functional. Evidence class: source-verified.
