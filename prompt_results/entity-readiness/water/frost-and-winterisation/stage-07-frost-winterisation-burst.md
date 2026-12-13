# Stage 7: Frost, winterisation and burst pipe (core loop)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**. This is the central stage of the entity.

## Evidence matrix

| Sub-mechanism | Public surface / symbol | Registration / caller | Handler / mutation | Persisted state | Settlement / observation | file:line | Evidence |
|---|---|---|---|---|---|---|---|
| Planting frost gate | `frostPlantingGate` | `plant_crop` path `src/farmbench/tools/registry-work-order-planting.ts:137-151` | computes gate; `failedStandRisk`/`frostStandFailed` in order effectData (`:1490-1525`) | work-order effectData | consumed by `crop-completion.ts:924-934` | `water-rights.ts:1260-1312` | source-verified |
| Frost-protection price | `FROST_PROTECTION_COST_CENTS = 18_000` | arm tool + outcome | - | - | charged by `armFrostProtection` | `water-rights.ts:1320` | source-verified |
| Frost-arm purchase | `armFrostProtection` via `manage_water_ops action=frost` | `src/farmbench/tools/registry/water-operations.ts:104-163` | tool validates `frostProtectionEligibility` on the field's real stand/forecast; engine charges 18,000, appends `FrostArmRecord`, capacity `MAX_FROST_ARMS_PER_NIGHT = 4` | `WaterOpsState.frostArms` | `waterOpsAlerts` `water-operations.ts:1066-1106` | `water-operations.ts:344-437` | source-verified |
| Frost-arm resolution | `advanceWaterOpsNight` | Night caller `src/farmbench/engine/labor-system.ts:559` | resolves due arms against seeded `dailyWeather(seed, targetDay).tMinC` (`water-operations.ts:460-462`); writes guard fields | `frostGuardOrdinal`/`frostGuardSurvivalFactor` | `FROST_PROTECTION_RESULT` notice (:475-483) | `water-operations.ts:439-512` | source-verified |
| Frost-protection outcome | `frostProtectionOutcome` | `advanceWaterOpsNight:468-471` | lift 0.35 when `forecastMinC <= 0`, else 0.2; survival `min(1, 0.5+lift)` = 0.85/0.70; cost 18,000 | - | - | `water-rights.ts:1365-1378` | source-verified |
| Guard consumed by agronomy | inline ordinal compare | `src/farmbench/engine/agronomy.ts:1818-1832` (whole field), `:2063-2095` (zones) | adds `FROST_GUARD_BUFFER_C` (3) and sets frost survival factor | - | `evaluateCropKillGates` → thermal quality `agronomy.ts:1981-1988` | `agronomy.ts:1818` | source-verified |
| Canonical guard predicate | `frostGuardActiveOn` | `water-operations.ts:456`, `tools/registry/water-operations.ts:378` | `guardOrdinal === year*365+day-1` | - | - | `water-rights.ts:2047-2056` | source-verified |
| Winterisation deadline | `WINTERISATION_DEADLINE_DAY = 280` | status tools | - | - | `get_winterisation_status`, field status | `water-rights.ts:951` | source-verified |
| Winterise tool | `winterise_irrigation` / `manage_water_ops action=winterise` | `src/farmbench/tools/registry/field-work.ts:492-500`; `tools/registry/water-operations.ts:225-245` | rejects no system, `ALREADY_WINTERISED` (:2330-2338), insufficient funds (:2340-2352); posts 6,000 c utilities/cash (:2355-2375) | stamps field at completion via `applyWinteriseCompletion` (:2412) | status views | `registry-work-orders.ts:2277-2427` | source-verified |
| Winterise completion (scheduled) | `applyWinteriseCompletion` | `src/farmbench/engine/crop-completion.ts:1715-1717`; direct path `registry-work-orders.ts:2412` | stamps `winterisedYearIndex`/`winterisedDay` | field | stands the Night burst check down | `water-rights.ts:1169-1191` | source-verified |
| Night burst check | `burstPipeOutcome` | `src/farmbench/engine/agronomy-field-weather.ts:253-306` (night only) | fires when has-system & overdue & (`frost` event or field `tMinC < 0`) (:263-278) | pushes `burstRepairs`, `BURST_PIPE` notice (:286-301) | - | `agronomy-field-weather.ts:253-306` | source-verified |
| Burst stamp + cost marker | `applyBurstToField` + `burstCostPosted: true` | `agronomy.ts:2131-2147` (Night sole writer) | sets `burstUntilDay`, `burstCostPosted` | field | - | `agronomy.ts:2134-2147` | source-verified |
| Burst billing | `settleAgronomyCharges` | `agronomy.ts:2168-2181` | posts repairs/cash for the burst total once, once-key `settlement:burst-irrigation-repair:<field>:<year>` | ledger + finance cash | - | `agronomy-charges.ts:12-107` | source-verified |
| Irrigation gate | `applyBurstFromField` / `pipeBurstIrrigationGate` | `checkIrrigationFeasibility:658`; settlement `applyIrrigateCompletion:1692` | blocks with `PIPE_BURST_ACTIVE`, enablingTool `repair_burst_pipe` | reads `burstUntilDay` | rejection code + durable notice | `water-rights.ts:1123-1137` | source-verified |
| Repair tool | `repair_burst_pipe` | `tools/registry/infrastructure.ts:626-729`, phase M/A/E | clears stamp via `clearBurstFromField`; charges only if `!burstCostPosted` | clears stamp+marker | `enablingTool: winterise_irrigation` | `infrastructure.ts:626-729` | source-verified |
| Window persistence | `burstActive` | absolute-day compare | `yearIndex*365+day < burstUntilDay` survives the year boundary | - | - | `water-rights.ts:1065-1073` | source-verified |

## Trace summary
1. A field with an irrigation system (`hasIrrigationSystem`,
   `water-rights.ts:1144-1158`) stays unwinterised past day 280. On a night with
   a frost event or field `tMinC < 0`, `burstPipeOutcome` returns `failed` with
   `burstUntilDay = absoluteDay(clock) + 21` and cost 65,000.
2. Night is the sole stamp writer (`agronomy.ts:2134-2147`) and bills once
   (`settleAgronomyCharges`, marker `burstCostPosted`; cash deducted at
   `agronomy.ts:2177-2203`).
3. `checkIrrigationFeasibility` and settlement both refuse irrigation with
   `PIPE_BURST_ACTIVE` until `repair_burst_pipe` clears the stamp.
4. `repair_burst_pipe` is cost-once: with `burstCostPosted` it clears without
   re-posting (`infrastructure.ts:655-707`); the Night once-key is the second
   guard (`agronomy-charges.ts:78-81`).

## Verified strengths
- One shared burst gate for feasibility and settlement (no order/settle mismatch).
- Cost-once across Night posting + repair (`burstCostPosted`, once key).
- The 21-day window uses absolute days and is durable across the year boundary.
- Winterisation stands the burst check down: `winterisationStatus.winterised`
  short-circuits `burstPipeOutcome` (`water-rights.ts:1028`).
- The public frost-arm tool validates the real stand/perennial crop and the
  seeded forecast before charging; the caller cannot arm a bare field.

## Weaknesses (see findings)
- **FW-02 (Low):** the guard survival factor multiplies thermal quality on every
  guarded day - including nights with no frost at all - because
  `guardedLastNight` alone sets it (`agronomy.ts:1818-1832`,
  `crop-kill-gates.ts:198-201`, `agronomy.ts:1981-1988`). An arm on a warm night
  costs 18,000 c *and* cuts that day's thermal quality to 0.70/0.85.
- **FW-03 (Low):** both agronomy passes inline
  `guardOrdinal === year*365+day-1` (`agronomy.ts:1818-1821`,
  `:2063-2068`) instead of `frostGuardActiveOn` (`water-rights.ts:2047`),
  contradicting that predicate's own "both passes should call this" contract.
- **FW-04 (Low):** `FrostArmRecord.id` is
  `FROST-<year>-<day>-<fieldId>` (`water-operations.ts:405`) with no target day,
  so two arms on one field/day for different target days share an id; the Night
  resolution matches arms by id (`.some((item) => item.id === arm.id)`,
  `water-operations.ts:488-492`).
- **FW-05 (Low):** `frostHarvestGateForField` (`water-operations.ts:779-812`)
  has no live caller; the live harvest gates call `frostHarvestGate` directly
  (`src/farmbench/tools/registry-work-order-harvest.ts:541,880`,
  `registry-work-orders.ts:682`).
- **FW-06 (Low):** the `BURST_PIPE` notice (`agronomy-field-weather.ts:293-300`)
  says "emergency repair posted" although only the bill posted - the field stays
  gated for up to 21 days - and carries no `enablingTool`; no observation alert
  surfaces an active burst, so the only agent-facing paths are
  `get_winterisation_status`, `get_water_status` and a failed irrigation.
- **FW-09 (Low):** the winterisation fee posts when the order is created
  (`registry-work-orders.ts:2355-2375`); a queued/active order that is later
  cancelled keeps the fee while the field stays unwinterised and burst-exposed.

## Stage verdict: **Partially functional**
The burst money path is fully functional; the frost guard and hazard
observability retain the gaps above.
