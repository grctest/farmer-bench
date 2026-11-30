# Gate 4 — Propagating

Canola failure must reach neighbours, hired hives, shared machines/bins, specialty-oil buyers and the following rotation crop through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` successor, `manage_bees`, `spray_field`, specialty sale tool. | `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Apiary domain gate; specialty market tools registered in markets domain. | `tools/registry.ts#availableToolsForState`, `tools/registry/markets-specialty.ts` |
| Handler | `beeHazardYieldFactor` applies when bloom spray coincides with foraging colonies; IP settlement checks `passedSpec`. | `engine/crop-completion-harvest.ts:1020`, `tools/registry/markets-specialty.ts:1382` |
| Engine mutation | `rotationPathogenPressure` charges tight canola rotations; `applySprayDriftComplaints` grades downwind neighbours. | `engine/crop-quality.ts#rotationPathogenPressure`, `engine/crop-interventions.ts#applySprayDriftComplaints` |
| Scheduler/Night caller | Night pest pressure, storage shrink and capacity binding are shared. | `engine/pests.ts#advancePestPressure`, `engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | `field.fieldHistory`, `apiaryContracts`, `inventory`, `specialtyIdentity`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `bloomSprayHiveRisk` advisory; pollination opportunity with `manage_bees`. | `engine/bees.ts#bloomSprayHiveRisk`, `engine/observe-alerts.ts:2181` |
| Recovery action | Hive booking, paid spray, aeration and lawful diversion. | `engine/bees.ts#pollinationFactor`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `canola_oil` programme requires approved SKU, isolation and filed documents; failure uses `failedLotPriceCents`. | `engine/specialty-contracts.ts:877-928`, `#identityPreservedSettlementCents` |
| Ledger/NAV settlement | Buyer discounts reach cash through `settledLotPriceCents`; no caller premium. | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/ledger.ts#postLedgerEntry` |

The following-crop propagation is correct in the negative direction: a preceding soybean/alfalfa/cover mix grants neither the +2% quality bonus nor an N credit to canola, while a tight canola rotation still takes the `ROTATION_INTERVAL_YEARS.canola = 2` pathogen pressure. A broad oilseed-category credit match does **not** exist — canola's only special relationship is the explicit `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` set, which excludes it from a credit rather than granting one.

Verdict: Fully functional. Evidence class: source-verified.
