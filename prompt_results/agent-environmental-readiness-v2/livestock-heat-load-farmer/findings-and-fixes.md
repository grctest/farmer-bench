# Findings and fixes - livestock heat load (re-audit)

Severity-ranked. Evidence labels: **source-verified** (read in current `src/`),
**committed-artifact** (a checked-in generated file), **runtime-probed**,
**historical**. No runtime probe, test, check chain or 365-day season was run
for this audit (operator compute limit), so every statement below is static.

## Resolved since previous audit

- **H1 Two incompatible heat-fertility authorities - Resolved.**
  `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` now
  delegates to `src/farmbench/engine/livestock-ration.ts#heatFertilityFactor`
  (`livestock-breeding.ts:346-350`), the same THI curve
  `#conceptionProbability` uses (`livestock-ration.ts:532-565`, `886-909`).
  Conception and gestation loss no longer use two different heat models.
- **L2 `heatFertilityFactor` barrel-only - Resolved.**
  It now has a live engine caller at `livestock-breeding.ts:348`, not just the
  `public/engine*.ts` barrels.

## Previous findings still open or partial

| Previous | Status | Current evidence |
|---|---|---|
| M1 double intake penalty on unmanaged layers | **Still present**, re-rated **High (H2)** | Proven statically: `livestock-husbandry.ts:248-269` already returns `yieldMultiplier: heatFactor` for an unmanaged herd, and `livestock-tick.ts:867-873` multiplies an extra `baselineHeatFactor` into the layer yield at `915-922`. |
| M2 shelter relief is a fixed constant | **Partially resolved** | Dairy tank cooling is a real paid action (`manage_dairy action=cool_tank/service_cooler`, `tools/registry/animal-care.ts:2010-2088`) and `airflowHours` now feeds the intake factor. But `#mitigateThermalLoad` still reads only `shelterKind` (`livestock-ration.ts:1076-1105`) and the ventilation automation is a frost heater that idles on hot nights (`automation-effects.ts:548-594`). See M4. |
| M3 no numeric heat-load forecast on herd readout | **Partially resolved** | `get_herd_status` now publishes `thi`, `heatDanger`, `heatThreshold` and `shelterKind` (`foundation.ts:590-614`), and broiler/feedlot heat-window alerts exist. Applied intake factor, thermal load, mitigation relief and a general 7-day band are still absent. See M6. |
| L1 heat thresholds unpublished | **Partially resolved** | The THI threshold is published, but `HEAT_BANDS` (32/38 C intake curve, recovery shares) and `#shelterThermalRelief` constants are still engine-internal, and `HEAT_BANDS.heatDangerThi` is dead (see L1). |

## Remediation claims checked

- `thiConceptionPenalty` and `gestationLossProbability` exist in
  `livestock-breeding.ts` (346-373) - **confirmed**.
- `WELFARE_MINIMUM_STANDARD` is canonical in `livestock-constants.ts:8` (`50`)
  and re-exported by `livestock-welfare.ts:21`; health and processing import the
  same value - **confirmed, single value**.
- "Breeding-tool weather item resolved: tool and night path share regime-aware
  weather" - **true for the climate regime** (`registry-livestock-husbandry.ts:429-434`,
  `livestock.ts:426-431`, `advanced-reproduction.ts:275-280`) but **incomplete
  for heat hazards**: none of those reads pass the persisted heat-dome event
  records, so the published dome uplift never reaches livestock (H1).
- "The suspected dead reproduction path never reproduced" - **confirmed**: the
  timed-AI Night path passes `aiWx.tMaxC` (`advanced-reproduction.ts:281-285`)
  and `advanceHerdGestation` receives `tMaxC`/`rhPct` (`livestock-tick.ts:783-789`).
- "Heat-fertility authorities still disagree" - **no longer true at the formula
  level** (both call `heatFertilityFactor`) but still true at the **input**
  level: AI/natural service pass `rhPct` (`registry-livestock-husbandry.ts:440-446`,
  `532-538`), timed AI does not (`livestock-genetics.ts:907-912`), and embryo
  transfer ignores heat (`advanced-reproduction.ts:403-411`). See M2.
- "Unmanaged layer flocks pay the heat-intake penalty twice" - **confirmed** (H2).

## Open findings

### High

#### H1. Heat-dome uplift never reaches livestock settlement or herd readouts

- Evidence (**source-verified**): `src/farmbench/engine/weather.ts:2098-2121`
  applies a heat dome's `tMaxUpliftC` (5-9 C) only when the caller supplies
  `events` and `tick`. The only production caller that does is agronomy
  (`agronomy.ts:1262-1274`). Every livestock read omits them:
  `livestock.ts:424-431` (Night `runWx`), `livestock-husbandry.ts:196-203`
  (`herdDiscipline`), `advanced-reproduction.ts:275-280`,
  `registry-livestock-husbandry.ts:429-434`, `foundation.ts:325-330`
  (`get_herd_status`), `tools/registry/observe.ts:1462-1467` (worker safety)
  and `observe-alerts.ts:3108-3113` (broiler heat window).
  `src/farmbench/catalog/data/events/events.json` declares `heat_dome` affects
  `["weather","agronomy","livestock","apiary"]`, and `get_events` publishes
  `tMaxUpliftC` (`tools/registry/events.ts:160-170`), so the agent can see a
  dome that the herd model does not feel.
- Impact: on a 1-in-6 heat-dome year the heat-lens agent's ration, intake,
  thermal-mortality, milk-tank and fertility decisions are all priced on a
  colder day than crops see; mitigation marginal benefit is understated.
- Fix: thread `events: state.events` and `tick: context.completedClock.ticks`
  through every livestock weather read (or add one
  `weatherForFarmState(state, clock)` helper that always does). Also make the
  feedlot window use a climate-aware forecast - `forecastWeatherWithConfidence`
  falls back to `dailyWeather(seed, targetDay)` with no regime
  (`weather.ts:604-653`, `observe-alerts.ts:3136-3141`).

#### H2. Unmanaged layer flocks are charged the heat-intake penalty twice on yield

- Evidence (**source-verified**): `herdDiscipline` computes `heatFactor` for
  every herd and its unmanaged early return sets both `gainMultiplier` and
  `yieldMultiplier` to it (`livestock-husbandry.ts:216-240`, `248-269`). In the
  same tick `baselineHeatFactor` is additionally set to
  `heatIntakeFactor(runWx.tMaxC)` when `speciesId === 'layer' &&
  !herdUnderManagement(herd)` (`livestock-tick.ts:867-873`), and
  `effectiveYieldMultiplier` multiplies it in
  (`livestock-tick.ts:911-922`):
  `(discipline.yield / thermalFactor) * baselineHeatFactor * parasite * thermalFactor`.
  The comment at 867-869 assumes unmanaged flocks do not carry the factor, but
  they do. Layer egg output consumes this multiplier
  (`livestock-tick-helpers.ts:566-574`). Gain is charged once; yield twice.
- Impact: at 38 C a dry unmanaged flock gets `0.7 x 0.7 = 0.49` instead of
  `0.7`; with a barn shelter the sheltered factor is multiplied by the
  unmitigated baseline, so paying for shelter is partly undone. It also means
  adding any husbandry seam removes a double penalty - a perverse incentive.
- Fix: remove `baselineHeatFactor` (keep 1) at `livestock-tick.ts:867-873` and
  `918`, or remove the heat term from the unmanaged early return and keep the
  baseline as the single charge. Add an invariant test that
  `effectiveYieldMultiplier` contains exactly one `heatIntakeFactor` per tick.

### Medium

#### M1. Gestation heat loss is evaluated only on the calving day

- Evidence (**source-verified**): in `livestock-breeding.ts:290-304`
  `gestationLossProbability(herd, context.tMaxC, context.rhPct)` is called
  inside `if (advanced.calved)`. No other caller exists (grep). A heat wave
  during gestation has no effect; a hot day that happens to be the due date
  can discard a full-term calf.
- Impact: sheltering or cooling during the hot part of pregnancy cannot
  protect the pregnancy; the loss looks like due-date weather luck.
- Fix: while `breeding.status === 'bred'`, evaluate a per-Night loss hazard
  each day (derive it from the same `gestationLossProbability` over the
  gestation length) and settle a lost pregnancy as its own event rather than
  only at term.

#### M2. Reproduction heat inputs differ across paths

- Evidence (**source-verified**): AI and natural service pass `tMaxC` and
  `rhPct` (`registry-livestock-husbandry.ts:440-446`, `532-538`); timed AI
  passes only `tMaxC`, so `heatFertilityFactor` defaults to 50% RH
  (`advanced-reproduction.ts:281-285`, `livestock-genetics.ts:877-914`);
  embryo transfer uses the fixed `EMBRYO_TRANSFER_SUCCESS = 0.5` with no heat
  (`advanced-reproduction.ts:403-411`).
- Impact: on the same hot humid day, a 250,000-cent embryo transfer is
  heat-immune while a 3,500-cent AI straw is not; timed AI under-penalises humid
  heat relative to both.
- Fix: pass `rhPct` through `syncProtocolConception`, and either apply
  `heatFertilityFactor` to embryo transfer or explicitly document it as a
  lab-controlled procedure in the tool result.

#### M3. Fertility heat stress starts at 27 C but the only heat warning starts at 32 C

- Evidence (**source-verified**): `HEAT_BANDS.fertilityOnsetC` is `27`
  (`livestock-ration.ts:837`) while `heatDanger`/heat alerts use
  `HEAT_STRESS_TEMP_C = 32` (`safety-system.ts:70`,
  `livestock-depth.ts:280-283`, `observe-alerts.ts:3102-3157`). The fertility
  factor is not published anywhere; the agent sees it only in the breeding
  response after paying a service fee.
- Impact: the agent can breed into a 29-31 C heat window with no warning and
  lose conception silently.
- Fix: publish `heatFertilityFactor` and its THI onset on `get_herd_status`
  thermal, and raise a pre-breeding alert at the fertility onset.

#### M4. Animal cooling is a static one-time setting; the ventilation controller is a frost heater

- Evidence (**source-verified**): `#shelterThermalRelief` is a fixed table
  (`livestock-ration.ts:1184-1225`) and `#mitigateThermalLoad` ignores
  ventilation (`1076-1105`). `airflowHours` is set once by
  `manage_livestock action=microclimate` for a 4,000-cent fee
  (`registry-livestock-husbandry.ts:1240-1245`); the `ventilation_controller`
  automation does nothing on a warm night (`automation-effects.ts:526-566`).
  The `manage_livestock` description advertises `airflowHours` and
  `predatorProofed` (`livestock.ts:97`), but neither is in the provider-facing
  argument surface (`fallbackArgKeysFor` at
  `input-schema-fallbacks.ts:1401-1420`; `V6_MANAGE_LIVESTOCK_ACTION_KEYS`
  `1161-1165`; neither key is in `COMMON_TOOL_ARG_KEYS` `1199+`).
- Impact: the "deploy cooling" leg is a one-off capital setting, not a daily
  decision; a native tool-caller cannot express the advertised airflow lever at
  all.
- Fix: add `airflowHours`/`predatorProofed` to the `manage_livestock` provider
  surface; have the ventilation controller write `airflowHours` on hot nights
  (or add a priced fan/sprinkler action with a daily cost); feed airflow into
  `mitigateThermalLoad`.

#### M5. Heat never raises stock-water demand

- Evidence (**source-verified**): water need is
  `dailyWaterLPerHead / 4 * (drought ? multiplier : 1)`
  (`livestock-tick-helpers.ts:354-356`); `#sizeWater` takes no temperature
  (`livestock-ration.ts:474-484`). Heat only subtracts 0.1 from intake when
  `waterReserveL` is exactly 0 (`livestock-ration.ts:989`).
- Impact: hot-weather drinking and trough capacity are not tested; an agent
  that fills water before a hot spell gets no credit over one that does not.
- Fix: scale water need by the heat/THI factor in `herdSufficiency` and pass
  `tMaxC` into `sizeWater`; publish the applied multiplier.

#### M6. Applied heat numbers and a general herd heat forecast are still missing

- Evidence (**source-verified**): herd reads publish THI, `heatDanger` and
  `thermalThreshold` (`observe-views.ts:4153-4176`,
  `foundation.ts:590-614`) but nowhere `heatIntakeFactor`, the thermal load or
  the mitigation relief actually applied (grep: no observation caller). Heat
  window alerts exist only for broiler (3 days) and feedlot (5 days)
  (`observe-alerts.ts:3102-3157`); dairy, layer, sheep and swine get none. The
  published layer `layMultiplier` is `layerProductionFactor` only
  (`observe-alerts.ts:4240-4252`), excluding the heat discount the egg output
  actually takes.
- Impact: the agent cannot see the heat penalty it is managing, nor be warned
  before it lands for most species; the lay number it sees overstates output.
- Fix: add a `heat` block (`tMaxC`, THI, `intakeFactor`, `thermalLoad`,
  `mitigationRelief`, 7-day band) to the herd observation/detail; extend the
  heat-window alert to all species; include heat in `layMultiplier` or label it
  as non-heat.

#### M7. Heat constants are provisional and heat mortality is nearly cosmetic

- Evidence (**source-verified**): `HEAT_BANDS`, `HEAT_INTAKE_FLOOR`,
  `HEAT_FERTILITY_FLOOR`, `SPECIES_HEAT_RECOVERY_SHARE` and the humidity
  uplift bands (`livestock-ration.ts:831-861`, `964-1002`) carry no calibration
  citation. The thermal mortality band is `0.02/365` per day at tMax >= 35 C
  (`livestock-ration.ts:1133-1138`), i.e. ~5.5e-5/day; the tick adds
  `HEAT_CONSEQUENCE_MORTALITY_SHARE = 0.0002` and prices the notice with
  `REALIZED_LOSS_DAILY_VALUE_SHARE = 0.02` (`livestock-tick.ts:155-156`,
  `978-981`). A 100-head herd therefore expects ~0.0055 heat deaths per hot day
  before shelter.
- Impact: the "punish unmitigated heat" leg is dominated by yield/gain cuts;
  mortality is too small to matter and no provenance tells the agent it is
  provisional.
- Fix: attach calibration sources/provisional provenance to each heat
  constant (as `nutrient-herd-detail.md` asks agents to read `evidenceStatus`),
  and re-derive heat mortality from heat-event data before calling the band
  calibrated.

#### M8. Thermal health penalty bypasses the health-penalty ledger

- Evidence (**source-verified**): `dHealth` is only
  `discipline.healthPenalty + parasite.healthPenaltyPerDay`
  (`livestock-tick.ts:946-948`), while `thermalHealthPenalty` is passed only as
  `stressLoad` (`1643-1648`). `updateLivestock` suppresses the +0.25/tick
  recovery only when `update.healthPenalty > 0` (`livestock.ts:294-302`), so on
  a hot day with no other penalty the herd still recovers health each tick.
- Impact: at the 32-35 C band the recovery can exceed the thermal condition
  damage, so heat stress does not even hold health flat; the comment at
  `livestock.ts:294-296` claims the opposite.
- Fix: `const recovering = (update.healthPenalty ?? 0) <= 0 &&
  (update.stressLoad ?? 0) <= 0 && !starved;` (or add the thermal penalty to
  `dHealth` once).

### Low

#### L1. Dead and duplicated heat code

- Evidence (**source-verified**): `thermalLoadMultiplier` and
  `certifiedMitigationFactor` have no callers (`livestock-ration.ts:857-878`;
  the tick re-implements the clamp with literals `0.75`/`1.25` at
  `livestock-tick.ts:927-930`); `HEAT_BANDS.heatDangerThi` (`839`) is unread;
  `HEAT_DANGER_THI` (`livestock-depth.ts:255`) is used only by the heat branch
  of `stressIsDangerous`, which has no heat caller (the live `heatStressDanger`
  at `280-283` compares to a humidity-matched 32 C threshold instead);
  `temperatureHumidityIndex` (`livestock-ration.ts:912-917`) duplicates
  `heatStressIndex` (`livestock-depth.ts:268-273`);
  `SHEAR_HEAT_RECOVERY_SHARE` (`livestock-husbandry.ts:1784`) duplicates
  `SPECIES_HEAT_RECOVERY_SHARE.sheep`.
- Fix: keep one THI implementation in a dependency-free module, delete the
  dead helpers/constants (or call `thermalLoadMultiplier` from the tick), and
  remove the duplicate shear share.

#### L2. Attrition notice points heat losses at predation

- Evidence (**source-verified**): every `HERD_ATTRITION` notice sets
  `enablingTool: 'manage_predation action=install controlId=electric_fence'`
  even when the loss is entirely heat or parasites
  (`livestock-tick.ts:950-963`); an explicit notice `enablingTool` overrides
  the code map (`observe-alerts.ts:4571-4574`, `4469-4472`).
- Fix: choose the enabling tool from the largest loss component (heat ->
  `manage_livestock action=shelter`/`microclimate`; parasites -> drench).

#### L3. Herd detail projection drops the thermal numbers

- Evidence (**source-verified**): `#herdDetailView`
  (`observe-views.ts:4042-4078`) copies `heatDanger` but not `thi`,
  `thermalThreshold` or `windChillC`, which the herd row carries
  (`4153-4176`); `herd.heatDanger` itself is never written by the engine (grep:
  only reads), so the detail field survives only because the projection adds it
  to the row before the detail is built.
- Fix: add `thi`/`thermalThreshold`/`windChillC` to `HerdDetailView`, and
  remove or populate the dead `heatDanger` state field.

#### L4. Two shelter authorities, and dead `set_shelter` vocabulary

- Evidence (**source-verified**): the paid `manage_livestock action=shelter`
  writes `herd.shelterKind` (`registry-livestock-followups.ts:996-1066`),
  while `move_herd` rewrites the same field from the housing kind
  (`tools/registry/housing.ts:500-515`, `housing.ts:52-63`). The committed
  fallback table still declares a `set_shelter` argument group
  (`input-schema-fallbacks.json`) but no `set_shelter` tool is registered
  (grep over `tools/` finds none).
- Fix: make one authority (preserve an explicit shelter override on housing
  moves, or drop the standalone action) and delete the `set_shelter` fallback
  keys or register the tool.

#### L5. `heatIntakeFactor` is an output-efficiency penalty, not an intake cut

- Evidence (**source-verified**): the factor is used only in the gain/yield
  multipliers (`livestock-tick.ts:911-922`, `livestock-husbandry.ts:216-240`);
  feed need and ration consumption never see it. Feed is consumed at full need
  on a hot day while output falls.
- Fix: either rename it to a heat-output factor or apply it to
  `feedNeedPerHead` so hot animals eat (and cost) less; document the choice.

#### L6. Shear heat relief is not advertised

- Evidence (**source-verified**): `shearReliefActive`
  (`livestock-husbandry.ts:1800-1810`) gives 120 days of heat/fly relief, but
  `shear_wool`'s description only mentions the wool clip
  (`crop-animal-expansion.ts:452-453`).
- Fix: mention heat/fly relief and the relief window in the tool description.

## Checked and working

- Thermal bands drive health, condition and mortality every tick from
  regime-aware weather (`livestock-ration.ts:1121-1167`,
  `livestock-tick.ts:228-281`).
- Shelter mitigation really reduces thermal mortality and health penalty in
  the tick, and the same relief cuts wind-chill load
  (`livestock-ration.ts:1076-1105`, `livestock-tick.ts:233-252`).
- Heat-adjusted gain and yield reach production (`livestock-tick.ts:911-945`,
  `1605`, `livestock-tick-helpers.ts:566-578`).
- Heat reaches conception on AI, natural and timed-AI Night paths, and
  gestation loss now shares the same fertility curve.
- Dairy tank heat is a live loss chain with paid cooling levers
  (`dairy-operations.ts:195-295`, `animal-care.ts:2010-2088`).
- Worker heat hazard is live (`safety-system.ts:70-76`, `labor-system.ts:825`),
  though it also misses the heat-dome uplift.
