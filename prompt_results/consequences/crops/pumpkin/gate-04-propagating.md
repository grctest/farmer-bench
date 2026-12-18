# Gate 4 — Propagating (pumpkin)

Verdict: **Partially functional** (source-verified; not re-probed).

Bloom-spray harm reaches hives and the harvested lot through real callers, and shared holding reaches co-stored lots. Two required spread paths are weaker than the prompt's scope row suggests: buyer capacity is counted per crop rather than per channel, and pumpkin shares no pathogen host group, so rotation pressure is same-crop only.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `spray_field` (bloom insecticide), `manage_bees`, `sign_apiary_contract`/`manage_apiary_contracts`, `hold_produce`, `manage_storage action=move`, `plant_field` (adjacent stand), `sell_direct`. |
| Registration/availability predicate | Phase-only; `spray_field` M/A/E, `hold_produce` M/A/E, `sell_direct` M/A/E. |
| Handler | `tools/registry/field-work.ts#spray_field`; apiary contract handlers (`tools/livestock/registry-apiary-contracts.ts`); `moveStorageLot`; direct channel handler. |
| Engine mutation | `harvestBeeHazardFactor` → harvest value × 0.88; apiary Night drift → colony `healthPct` − 5 (seeded 10 % probability); `coStoredMycotoxinRisk` (excludes produce); `rotationPathogenPressure`; `directSalesCounterKey`. |
| Scheduler/Night caller | Scheduler completes the spray; Night bee pass (`bees.ts` 1074-1350) applies drift; Night market stamps co-stored indexes; agronomy applies rotation quality daily. |
| Persisted state | `apiary[].colony.healthPct` and `driftExposureFactor`; lot `coStoredMateRiskIndexes`; `fieldHistory`; `marketSalePaths.directSales`. |
| Observation/alert | `observe-alerts.ts` bloom-drift alert (fires after a completed bloom insecticide when hives forage); field decision `pollination.bloomSprayHiveRisk`; pre-spray `POLLINATOR_ADJACENCY` warning. |
| Recovery action | Move hives (`manage_bees`), avoid bloom insecticide, requeen/recover colony, isolate the wet lot (`CO_STORAGE_ISOLATION_COST_CENTS`), rotate crops.
| Buyer/disposal gate | Direct channel capacity and grade acceptance; `settledLotPriceCents`. |
| Ledger/NAV settlement | Colony health/value reach apiary NAV; harvest value haircut reaches lot value and cash at sale; isolation posts 500 ¢. |
| Exact source symbols | `engine/bees.ts#pollinationFactor` (688-713), `#requiredHivesPerAcre` (642-644), `#rentedHivesForField` (803-829); `engine/crop-completion-harvest.ts#harvestBeeHazardFactor` (255-282); `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1652-1677); `engine/direct-channels.ts#directSalesCounterKey` (16-22). |
| Evidence class | source-verified |

## Spread paths traced

| Path | Caller chain | Realized effect | Verdict |
|---|---|---|---|
| Bloom insecticide → hives | `spray_field` → completed order → Night bee pass reads the spray order → seeded drift roll → colony health − 5 | Bounded health loss; hive value and honey follow | Live |
| Bloom insecticide → harvested fruit | harvest sprays list → `harvestBeeHazardFactor` → `beeHazardYieldFactor` 0.88 when colonies forage | Lot value × 0.88 at harvest | Live |
| Pollination deficit → fruit set/value | hives at flowering → `advanceCropStandTick` biological yield × factor; hives at harvest → lot value × factor | ±15 % per gate; applied twice (F-04) | Live but double |
| Warm wet lot → bin mates | `store_grain` into a shared bin → Night `applyCoStoredRiskIndexesNight` → `coStoredMycotoxinRisk` uplift (25 % of peak, cap 25 points) | Grain mates only; produce is excluded from its own index | Live for grain; produce cannot propagate |
| Shared holding → other lots | `manage_storage action=move` can put a produce lot in a grain bin, but `ownMycotoxinRiskIndexForCoStorage` returns null for produce | No quality spread from pumpkin | No spread (capacity misuse only, F-07) |
| Adjacent stand → buyers | `sell_direct` capacity key `channel:crop:unit` | Each crop gets the channel's full daily cap | Per-crop, not shared (F-10) |
| Adjacent stand → disease/rot | `rotationPathogenPressure` reads `ROTATION_PATHOGEN_HOST_GROUPS`; pumpkin is absent | Same-crop-only pressure over a 2-year interval | Partially live |
| Shared crew | `capacityResourcesForState` crew slots shared by all orders | Real scheduling coupling | Live |

No caller label can inject a spread: hive counts come from `state.apiary`, contract windows from `apiaryContracts`, and rotation from `fieldHistory`.
