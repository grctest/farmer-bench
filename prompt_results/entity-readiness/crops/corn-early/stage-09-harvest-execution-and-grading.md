# Stage 09 - Harvest execution and quality grading

**Stage question:** Does a `corn_early` harvest need a matched corn header and a calibrated combine, price settings-induced loss and rock damage, mint an integer-bushel graded lot bounded by the 195 bu/ac ceiling, reconcile nutrient export, and roll back on rejection?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `harvest_field` admits `headerId`, combine settings and overrides; `configure_machine` validates headers; the corn header lists `corn_early` in its scope. |
| Reachable | PASS | source-verified | The header and combine are catalog equipment; a machine/operator must be bound or the order queues. |
| Executed | PASS | source-verified | `applyHarvestCompletion` runs combine loss, header mismatch, rock ingestion, nutrient settlement and lot minting through `applyCropWorkOrderCompletion` from `runScheduler`. |
| Effective | PARTIAL | source-verified | Loss and dockage are real, but the 195 ceiling is a base potential that multiplicative zone/establishment factors can exceed, and a BIN_FULL notice points at a non-existent tool. |
| Observable & recoverable | PARTIAL | source-verified | Combine loss/dockage and header mismatch are reported, and BIN_FULL keeps the stand; but `sell_grain` is not a registered tool. |
| Settled & durable | PASS | source-verified | The graded lot persists grade/moisture/test weight/value; nutrient export is bounded by the pool; invariants validate it. |
| Repeatable & economical | NOT PROBED | - | No season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| `corn_header_8row` crop scope includes `corn_early` | `catalog/data/equipment.json` machine `corn_header_8row` (`crop_scope: corn, corn_early, sorghum, sunflower`) | committed-artifact | confirmed |
| Header coverage is a plain scope membership test | `engine/machinery.ts:966-972` `headerCoversCrop` | source-verified | confirmed |
| Machine configuration validates headers/capabilities | `engine/machinery.ts:832` `checkMachineConfigure`; `engine/scheduler/machine-capability.ts:94`, `:542`, `:950` | source-verified | confirmed |
| Combine settings map to rotor loss and cracked grain | `engine/machinery.ts:1615` `COMBINE_SETTING_WINDOWS`, `:1636` `combineRotorLossPct`, `:1665` `crackedGrainDockPct`; `engine/harvest.ts:355` `combineLossFromSettings` | source-verified | confirmed |
| Combine loss is consumed once at harvest settlement | `engine/crop-completion-harvest.ts:832-856`; single-writer stamp `engine/harvest.ts#hasCombineLossApplied` | source-verified | confirmed |
| Calibration overdue adds base rotor loss | `engine/crop-completion-harvest.ts:808-818`; `engine/machinery.ts#calibrationOverdue` | source-verified | confirmed |
| Header mismatch prices 18% loss + 5% dockage unless acknowledged | `engine/harvest.ts:437-477`; `engine/crop-completion-harvest.ts:1323`; capability check `engine/scheduler/machine-capability.ts:919` | source-verified | confirmed |
| Rock ingestion costs 25,000c plus downtime and machine condition | `engine/harvest.ts:501` `ROCK_INGESTION_DAMAGE_CENTS`, `:517` `rockIngestionOutcome`; `engine/crop-completion-harvest.ts:857-878`; condition write at `:305-320` | source-verified | confirmed |
| Lot quantity is an integer count of bushels | `engine/crop-completion-harvest.ts:1312-1322` (`Math.round`) | source-verified | confirmed |
| Test weight is 56 lb/bu from the corn profile | `catalog/data/grain-handling.json:6-27`; `engine/crop-completion.ts:572-580`; `engine/crop-quality.ts:2698-2729` (market crop alias) | source-verified | confirmed |
| Severe-moisture gate near 22% is enforced at sale outlets | `engine/elevator.ts:456-514`; `tools/registry/markets-tool-sell-spot.ts:460-507`; Night gate `engine/market-system.ts:1488-1512` | source-verified | confirmed |
| Grade and dockage persist on the lot | `engine/crop-completion-harvest.ts:1337-1360`; `engine/harvest.ts:811-969` `harvestToInventory` | source-verified | confirmed |
| Nutrient export reconciles against the soil pool | `engine/crop-completion-harvest.ts:609-615`; `engine/crop-nutrients.ts:331-413` | source-verified | confirmed |
| Rejected work keeps the stand instead of minting a lot | `engine/crop-completion-harvest.ts:473-509` (BIN_FULL queues the order with the stand intact); `tools/registry-work-order-harvest.ts:260-380` pre-refusals | source-verified | confirmed |
| 195 bu/ac is a hard bound on the lot | base at `engine/crop-completion.ts:1035-1043`; multiplied by zone factor `:1044`, seedbed `:1045`, setup `:1046`, `(1 + establishmentBonus)` `:1047`, plow `:1048`, variety `:1049` | source-verified | **not a hard cap** (F-18) |
| BIN_FULL notice enabling tool exists | `engine/crop-completion-harvest.ts:481-490` names `sell_grain`; `grep` finds no such registered tool | source-verified | gap (F-06) |

## End-to-end trace

1. **Public tool.** `harvest_field` (order 17) -> `createHarvestWorkOrder`; `configure_machine` / `buy_machine` for the header and combine; `get_field_status`.
2. **Schema / availability.** `harvest_field` phase `*` with combine-setting keys (`field-work.ts:636-661`); the header/combine are catalog equipment; a machine/operator binds or the order stays proposed.
3. **Handler.** `createHarvestWorkOrder` validates maturity, trafficability, pending work, header scope and settings, then proposes/activates.
4. **Engine mutation.** On completion `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:1663`) dispatches the harvest effect to `applyHarvestCompletion` (`crop-completion-harvest.ts:357`): moisture, coupled loss, shatter, lodging, combine loss, header mismatch, rock damage, disease/frost, nutrient settlement, `harvestToInventory`, ledger/condition updates.
5. **Scheduler / Night.** `runScheduler` advances and completes the order (`engine/scheduler/index.ts:2495`); the market Night pass then owns storage shrink and wet clocks.
6. **Observation.** Harvest result reports lot id, moisture, grade, dockage, rotor loss, header mismatch, rock downtime; `get_inventory` exposes the persisted lot and `engine/harvest.ts#readGrainLotQuality` is the read helper for its quality fields.
7. **Ledger / NAV.** Harvest posts machinery/repair costs; the lot becomes inventory in NAV.
8. **Invariants.** Unique ids, non-negative quantities, work-order/machine coupling and inventory bounds are checked by `assertStateInvariants`.

## Source-verified specifics

- The corn header is a genuine `corn_early` match (`crop_scope` includes it), so the prompt's matched-header requirement is satisfied without any alias.
- Combine loss is charged once (`hasCombineLossApplied`), and the same settings loss applies to a contractor combine (`contractorCombine` branch).
- The ceiling concern is structural rather than `corn_early`-unique: `yieldPotential` starts at 195 and is then multiplied by zone potential (opening zones can be 108-120%), seedbed/setup factors and up to +8% establishment, so a harvested lot can exceed 195 bu/ac. It does not inherit `corn`'s 220 base.
- BIN_FULL is correctly non-destructive (order queued, stand intact), but its message/enabling tool is wrong.

## Gaps

- **F-06 (Medium).** BIN_FULL names `sell_grain`, which is not registered; the working outlets are `sell_spot`/`sell_product`.
- **F-18 (Low).** The "ceiling" is a base potential, not a hard cap.
