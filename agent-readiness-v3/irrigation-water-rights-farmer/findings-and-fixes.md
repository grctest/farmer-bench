# Findings and fixes — irrigation and water-rights farmer (v3, seed 1)

Severity-ranked findings with exact file/symbol-level fixes. "NEW" = not present in the related v2 audits; "still-open" = re-verified from v2; "FIXED" = repaired after v2 and verified in current code. Every finding was re-derived from current source and seed-1 dispatcher probes.

## Severity ranking

| ID | Severity | Status | Finding | Stage |
|----|----------|--------|---------|-------|
| IW-01 | Critical | NEW | Winterisation work order cannot complete; burst-pipe bill unavoidable | 5 |
| IW-02 | High | NEW | Frost protection resolves one day late; intended freeze unprotected | 5 |
| IW-03 | High | NEW | ET-deficit/Ky yield math documented but unwired | 6 |
| IW-04 | High | still-open (v2 PA-5) | VRI averaged to a whole-field mean; per-zone settlement dead code | 4 |
| IW-09 | High | still-open | No profitability floor; seed 1 −$56,346 | 7 |
| IW-05 | Medium | NEW | Buying `domestic_well` cuts well flow 20x; drought/reliable-flow unwired | 2 |
| IW-06 | Medium | NEW | Winterisation deadline not surfaced; rights/advice absent from field read | 1 |
| IW-07 | Medium | NEW | `get_management_zones` blind to VRI management zones | 4 |
| IW-08 | Medium | still-open (v2 PA-16) | `schedule_fertigation` partially commits | 4 |
| IW-11 | Low | NEW | `setDrainageOutlet` needs tile installed first | 5 |
| IW-10 | — | FIXED | Water-date invariant crash (`normalizeWater` writes day) | 6 |

---

## IW-01 — Critical — NEW — Winterisation is a public-surface dead end

**Evidence (probe, seed 1).** `irrigate_field({fieldId:'F-001',mm:8})` -> OK, then `winterise_irrigation({fieldId:'F-001'})` -> OK with order `WO-002`, `status:"proposed"`, `machineId:null`, `operatorId:null`, `dueDay:280`. After four `end_day` advances the order is still `proposed` and `field.winterisedYearIndex` is undefined. `activate_work_order({orderId:'WO-002'})` -> `VALIDATION_ERROR {field:'machineId'}`. `activate_work_order({orderId:'WO-002', machineId:'utility_tractor_75', operatorId:'W-owner'})` -> `NO_CAPABLE_EQUIPMENT {operation:'winterise_irrigation'}`.

**Root cause.** `createWinteriseIrrigationWorkOrder` uses bare `createOperationWorkOrder` with no activation (`src/farmbench/tools/registry-work-orders.ts:1281-1286`); the scheduler never advances a `proposed` order. `activate_work_order` gates on the union of catalog machine capabilities (`src/farmbench/tools/registry-work-order-activation.ts:520-533`), and no machine declares `winterise_irrigation`. The only writer of the field stamp is `applyWinteriseCompletion` (`src/farmbench/engine/water-rights.ts:593-615`), reached only from a completed order (`src/farmbench/engine/crop-completion.ts:1187-1188`). Because the stamp is never set, the Night check at `src/farmbench/engine/agronomy.ts:544-585` fires `burstPipeOutcome` and posts 65,000 cents (`agronomy.ts:1053-1086`) on any irrigated field after day 280 + cold snap.

**Fix.** In `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`, either route through `maybeActivateCropWorkOrder(input, undefined, created, { requireRunnable:false })` and add `winterise_irrigation` to the equipment capability set used by `registry-work-order-activation.ts:523-527`, or add a dedicated no-machine path that calls `applyWinteriseCompletion` directly for a field with `hasIrrigationSystem(...)`. Regression: fresh run -> irrigate -> winterise -> advance to day 281 -> assert `winterisedYearIndex` set, no `BURST_PIPE` notice, no 65,000-cent `repairs` posting.

---

## IW-02 — High — NEW — Frost protection lands one day late; survival factor advisory-only

**Evidence (probe).** `manage_water_ops({action:'frost',fieldId:'F-001'})` on day 5 produced arm `FROST-0-5-F-001`, `targetDay:6`. On day 6 morning the arm was still `resolved:false` and `frostGuardOrdinal:undefined`; on day 7 morning `resolved:true`, `frostGuardOrdinal:6`, notice `Frost protection on F-001: survival 0.85`.

**Root cause.** `armFrostProtection` sets `targetDay = armedDay+1` (`src/farmbench/engine/water-operations.ts:118-145`); `advanceWaterOpsNight` resolves when `targetDay <= clock.day` (`water-operations.ts:170-172`), i.e. night D+1, and stamps `frostGuardOrdinal = D+1` (`water-operations.ts:197-199`). Agronomy consumes the +3°C buffer only when `frostGuardOrdinal === yearIndex*365 + day - 1` (`src/farmbench/engine/agronomy.ts:900-908`), i.e. day D+2. `frostProtectionOutcome().survivalFactor` is emitted only in a notice (`water-operations.ts:175-186`), not applied to stand quality/kill gates.

**Fix.** Set the arm target to the arm's own Night (`targetDay = clock.day`) in `armFrostProtection`, keeping `frostGuardOrdinal = now` so the `day - 1` agronomy check consumes it on day D+1; or change the agronomy comparison to `=== now`. Apply `frostProtectionOutcome().survivalFactor` to the guarded stand's quality/kill gate in `src/farmbench/engine/agronomy.ts:899-914` instead of notice-only. Regression: arm in Evening of D, advance one day, assert guard consumed on D+1 and a frost-sensitive stand survives a temperature that would otherwise kill it.

---

## IW-03 — High — NEW — ET-deficit/Ky yield math unwired

**Evidence.** `grep` finds no non-test callers of `etDeficitYieldFactor`, `WATER_STRESS_KY`, or `kyForCropStage` outside `src/farmbench/engine/yield.ts:118-160`. The live water-quality channel is `1 - waterStress(cropNutrients.soil)` at `src/farmbench/engine/agronomy.ts:987-992`, with `waterStress` from `src/farmbench/engine/soil.ts:434-441`. `lat.md/crops:23` still presents the Ky relation as live.

**Fix.** Compute ETa/ETm in the agronomy field pass and fold `etDeficitYieldFactor(cropId, etActual, etPotential, stage)` into `waterQuality` at `agronomy.ts:987-992`, falling back to `1 - waterStress(soil)` when ET inputs are missing. Keep no-irrigation runs bit-identical.

---

## IW-04 — High — still-open (v2 PA-5) — VRI per-zone settlement is dead code

**Evidence.** `settleVariableIrrigation` / `withIrrigationSettlement` (`src/farmbench/engine/variable-irrigation.ts:92-127`) have no callers; `applyIrrigateCompletion` uses the acreage-weighted mean `variableIrrigationFactor(field)` (`src/farmbench/engine/water-rights.ts:840`). Probe after storing factors 1.4/0.7/0.7 on Z-01..Z-03: `field.vriSettlement` stayed `undefined`. `set_variable_irrigation` itself is reachable after `soil_test precision_grid` creates zones (probe OK).

**Fix.** Call `settleVariableIrrigation(field, appliedMm)` in `applyIrrigateCompletion` and write via `withIrrigationSettlement`, applying each zone's `effectiveMm` to a per-zone soil-water seam; retain `variableIrrigationFactor` as a legacy fallback only. Otherwise rename it `wholeFieldIrrigationFactor` and correct `lat.md/land-water:57` and `lat.md/crops:71-73`.

---

## IW-09 — High — still-open — No profitability floor

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 profit −5,634,594 cents; seeds 2/3 similarly negative (full season `completed`). `lat.md/agent-readiness:27,35` and `README.md:3-7` confirm uncalibrated economics and no floor.

**Fix.** External-data/product decision: calibrate fixed costs/yields so at least one reference seed is profitable; do not add arbitrary constants. After IW-01/IW-03 land, add a seed-1 with/without-irrigation validity regression that fails when the irrigated run is not better off or still pays a burst bill.

---

## IW-05 — Medium — NEW — Buying a right can cripple well capacity; drought math unwired

**Evidence.** `catalog/data/water/water.json:8` `domestic_well.max_flow_lpm = 150` vs `DEFAULT_WELL_FLOW_LPM = 3000` (`water-rights.ts:37`); `buy_water_right` writes `capacityLpm: source.max_flow_lpm` (`src/farmbench/tools/registry/water.ts:196`). Probe: free implied right had 3000 LPM; after buying `domestic_well`, 150 LPM. `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceCostCents`, `selectWaterSource` have no live callers outside `src/farmbench/catalog/water.ts`.

**Fix.** Warn/refuse on a capacity regression in `buy_water_right` unless explicitly allowed; wire reliable flow + drought severity into the stored `capacityLpm` and into `wellCapacityMm`; expose `selectWaterSource` as advice.

---

## IW-06 — Medium — NEW — Water deadlines and advice not surfaced proactively

**Evidence.** `get_field_status` rows (`src/farmbench/tools/registry/observability.ts:158-192`) and `buildObservation` field rows (`src/farmbench/engine/observe.ts:648-683`) carry `soilWaterMm` only; `namedDeadlines` (`observe.ts:1608-1810`) has no winterisation entry. Rights/cap/last-irrigation are visible only through `get_water_status`; window advice only through `scout_field`.

**Fix.** Add rights/cap/well/last-irrigation fields and `irrigationWindowAdvice` to `get_field_status`; add a named winterisation deadline with `enablingTool:'winterise_irrigation'` in `namedDeadlines` (after IW-01).

---

## IW-07 — Medium — NEW — Zone read tool blind to VRI zones

**Evidence.** After `soil_test precision_grid` created three `managementZones`, `get_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool`, line 1502) returned `zoneCount:0, zones:[]` because it reads realism `field.zones` only, while `get_field_status` reported the management zones.

**Fix.** Union `field.zones` and `field.managementZones` in that tool's invoke.

---

## IW-08 — Medium — still-open (v2 PA-16) — Fertigation partial commit

**Evidence.** `schedule_fertigation` (`src/farmbench/tools/registry/crop-animal-expansion.ts:280-313`) books irrigation first, fertilizer second; probe before input delivery returned `INSUFFICIENT_INVENTORY` but the irrigation order remained in `workOrders`.

**Fix.** Stage both orders and return pre-call state on fertilizer failure with `NEEDS_INPUT_DELIVERY` naming `order_input`.

---

## IW-11 — Low — NEW — Drainage outlet needs a tile prerequisite

**Evidence.** `manage_water_ops action:'outlet'` -> `NOT_FOUND {fieldId:'F-001'}` because `field.drainage` is absent; `setDrainageOutlet` checks it at `src/farmbench/engine/water-operations.ts:315-316`. `install_tile` exists (`src/farmbench/tools/registry/field-work.ts:864`).

**Fix.** Include the enabling tool `install_tile` in the `NOT_FOUND` payload of `setDrainageOutlet`/the water-ops tool.

---

## IW-10 — FIXED — Water-date invariant crash

**v2 claim (crops-only F-01):** `irrigate_field` -> next tick threw `water.lastIrrigation date is invalid` because `normalizeWater` wrote a year without a day.

**Current evidence.** `normalizeWater` now writes `lastIrrigationDay: water.lastIrrigationDay ?? day` (`src/farmbench/engine/water-rights.ts:89`), and `applyIrrigateCompletion` writes both `lastIrrigationYearIndex` and `lastIrrigationDay` (`water-rights.ts:879-880`). Probe: `irrigate_field` -> `end_day` completed with no throw; water showed `lastIrrigationDay:1` and a day-stamped irrigation event. Verified FIXED.

## Status of related v2 findings not re-raised here

- `crops-only F-01` (irrigation crash) — FIXED (IW-10).
- `precision-agronomy PA-5` (VRI mean) — re-raised as IW-04, still-open.
- `precision-agronomy PA-16` (fertigation partial commit) — re-raised as IW-08, still-open.
- `precision-agronomy PA-7` (information never pays) — subsumed by IW-09; a seed-1 v2 probe found no measurable irrigation yield effect, consistent with IW-03.
- Water-date, NAV buckets for water-right capital, and owner-only Night passes (`runNightDomainPasses`) are all in place in current code; no regressions found in this scenario's probes.
