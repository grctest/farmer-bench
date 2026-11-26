# Stage 9 — Harvest execution and quality grading

Stage verdict: **Partially functional**. Header/Combine/rock/loss wiring and integer, 32 lb/bu lot accounting are source-verified; no automatic straw byproduct lot is produced from the `straw_yielding` flag.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Compatible grain header required at order creation | source-verified | `harvest.ts:309-324` `headerMismatchAtOrder`; `registry-work-order-harvest.ts:144`; `equipment.json:658-690` (oats in `grain_header_20ft` scope) | Pass |
| `checkMachineConfigure` / `COMBINE_SETTING_WINDOWS` wired | source-verified | `machinery.ts:463` `checkMachineConfigure`, `:1033-1077` combine windows; `registry/machinery-configure.ts:143`; `work-order-activation.ts:852` | Pass |
| `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss` | source-verified | `harvest.ts:189-239`; `machinery.ts:1083`; `machinery-system.ts:298,736` | Pass |
| `headerMismatchOutcome`, `rockIngestionOutcome` wired | source-verified | `harvest.ts:280-294,343-354`; `crop-completion.ts:1003-1019` | Pass |
| Integer bushel quantities, 32 lb/bu TW, severe-moisture gate, grade/dockage persisted | source-verified | `harvest.ts:418-476`; `crop-quality.ts:864-883`; `markets-tool-sell-spot.ts:304-326` | Pass |
| 90 bu/ac ceiling bounds the lot | source-verified | `crops/oats.json:59-62`; `crop-completion.ts:579-585` `yieldPotential` uses catalogMaxYield; `biologicalYieldPerAcre` ≤ potential (`phenology.ts:401-407`) | Pass |
| Nutrient export reconciled against soil pool | source-verified | `crop-nutrients.ts:325-339`; `crop-completion.ts:873-879` | Pass |
| Rejected work rolls back rather than minting a lot | source-verified | `applyHarvestCompletion` throws before `harvestToInventory` (`crop-completion.ts:756-795`); dispatcher transactional `invokeBatch` (`tools.md:17`) | Pass |
| `straw_yielding` flag produces a real byproduct lot | source-verified | no flag reader; `bale_straw` converts generic residue via separate work order (`crop-operations.ts:1278-1316`) | **Fail** (OAT-01) |
| Grade moisture threshold uses oats 16% gate | source-verified | literal 15.5 at `crop-completion.ts:1179` | **Fail** (OAT-10) |

## Full trace

1. **Public tool / action + exact schema.** `harvest_field` (generated closed schema, required `[['field_id','fieldId']]`, optional `headerId`, `cylinderConcaveMm|concaveClearanceMm`, `fanRpm|fanSpeedRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `trafficOverride`, `machine_id`, `operator`) — `tools/registry/field-work.ts:373-383`; `start_work_order operation='bale_straw'` — `scheduler.ts:280-284`; `manage_harvest action='set_straw_fate'` — `harvest-logistics.ts:81`.
2. **Registration / availability predicate.** `fieldWorkToolEntries` (`tools/registry.ts:134`), `harvestLogisticsToolEntries` (`:121`), `machineryToolEntries` (`:169`); `REQUIRED_TOOL_ARGS.harvest_field` at `:277`; no duplicate name (`TOOL_BY_NAME`, `:432-441`).
3. **Handler.** `createHarvestWorkOrder` refuses incompatible header at creation (`registry-work-order-harvest.ts:144`), binds machine/operator via `maybeActivateCropWorkOrder`; `manage_harvest` writes `field.strawFate` (`harvest-logistics.ts:183-195`) — a label only.
4. **Engine mutation.** `applyHarvestCompletion` computes value factors (`:1138-1147`), test weight band (`:1151`), lot (`:1152-1238`), residue (`:1249-1255`), field history (`:1286-1305`), and machinery downtime (`:1011-1019`); `bale_straw` completion mints `L-{order.id}-STRAW` kg lot (`:1306-1315`).
5. **Scheduler / Night caller.** `createSchedulerSystem` gates completion and posts fuel/wear (`lat.md/scheduler.md:35`); `runTick` scheduler→agronomy→machinery (`tick.ts:26-43`); `machinery-system.ts:736` applies combine loss once per lot.
6. **Persisted state + invariants.** Lot fields above; `field.cropStand` removed, `field.residueKgHa` retained, `field.fieldHistory` appended; `assertStateInvariants` checks lot id uniqueness (`state/invariants.ts:807`), safe integers (`:967-975`), ledger cash (`:699`).
7. **Observation / alert.** `readGrainLotQuality` exposes grade/moisture/protein/test weight/PHI (`harvest.ts:493-519`); `preSaleStorageRiskView` (`observability.ts:171`); harvest report carries rotor/cracked/shatter/crust/disease facts (`crop-completion.ts:1185-1237`).
8. **Ledger / NAV settlement.** Lot value = `quantity × (valueCentsPerUnit − dockage)` (`harvest.ts:453-459`); NAV counts inventory at `lot.valueCents` (`scoring.ts:452-459`); straw lot credited `other_income` at creation (`crop-operations.ts:1284-1300`) and settled by `sell_bulk_lot` at catalog price (`tools/registry/manure.ts:89-125`).
9. **Exact source symbols.** `harvest.ts:309` `headerMismatchAtOrder`, `:189` `combineLossFromSettings`, `:418` `harvestToInventory`, `:493` `readGrainLotQuality`; `crop-completion.ts:743` `applyHarvestCompletion`, `:1151` `grainTestWeightBand` call; `crop-operations.ts:1278` bale straw; `machinery.ts:463` `checkMachineConfigure`, `:1033` `COMBINE_SETTING_WINDOWS`; `soil-grading.ts:173` `STONE_SENSITIVE_CROPS`.
10. **Evidence class.** `source-verified`; no runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Harvest and straw work-order tools registered once. |
| Reachable | Pass | Header incompatibility fails at creation with `configure_machine` enabling tool. |
| Executed | Pass | Work orders bind and mutate state. |
| Effective | Partial | Grain lot fully priced; straw byproduct not flag-driven (OAT-01). |
| Observable + recoverable | Pass | Harvest report and lot reads. |
| Settled + durable | Pass | Single-writer combine loss; integer lot. |
| Repeatable + economical | Pass | Repeat cycles source-verified; no runtime claim. |

**Findings:** OAT-01, OAT-10, OAT-11.
