# Findings and fixes - stock water freezing (fresh audit)

Ranked High / Medium / Low. Every finding is source-verified at file/symbol
level in the current tree. No runtime probe, dispatcher probe or live model
provider was run for this audit (RULES.md), so no finding claims a runtime
outcome. The earlier run in this folder was re-read; each prior item is carried
only where it still reproduces, and new items are marked NEW.

Summary: **3 High, 4 Medium, 3 Low**.

## SWF-01 - Rotation refusals become harness errors because their codes are unregistered

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/grazing.ts#GRAZING_ERRORS` (`grazing.ts:63-67`),
  `src/farmbench/tools/registry/housing.ts` (`housing.ts:707-718`,
  `817-844`, `895-906`), `src/farmbench/tools/tool-codes.ts` (only `FENCE_DOWN`
  at `tool-codes.ts:513`; `requireToolResultCode` at `884-889`),
  `src/farmbench/runner/dispatcher.ts` (`1485-1508`)
- Why: `checkRotation` returns `WATER_FROZEN` and `PASTURE_REST_REQUIRED`, but
  only `FENCE_DOWN` is registered. The dispatcher turns an unregistered
  handler code into `HARNESS_ERROR` with `harness: true`, and
  `requireToolResultCode` throws on the same code in the envelope. A normal
  "too soon to re-enter" or "water is frozen" refusal is scored as a
  programming fault, not an agent decision.
- Exact fix: register `WATER_FROZEN` and `PASTURE_REST_REQUIRED` (preferably
  all of `GRAZING_ERRORS`) in `TOOL_RESULT_CODES` and
  `DOMAIN_REJECTION_CODES`, and add `enablingTool` (`manage_water_ops` for
  frozen water, `end_phase`/rest for the rest gate) to the housing handler
  data.
- Regression, positive: a rotation onto a frozen or under-rested paddock
  returns a domain rejection with an enabling tool and does not increment the
  harness-fault count.
- Regression, negative: `FENCE_DOWN` keeps its status, and a valid rotation
  still returns `OK` with the grazed paddock mutation.

## SWF-02 - Three heating authorities disagree; the paid round and paddock heat do not reach the tick

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`
  (`livestock-tick.ts:809-817`; `retainedWaterQuality` at `316-324`),
  `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`
  (`206-216`), `src/farmbench/engine/water-operations.ts#stockWaterHeated`
  (`167-182`), `src/farmbench/engine/livestock-husbandry.ts#effectiveWaterHeated`
  (`727-737`), `src/farmbench/engine/livestock.ts` (`541-542`),
  `src/farmbench/engine/water-operations.ts#checkStockWater` (`571-614`)
- Why: `checkStockWater` stamps `stockWaterClearDay` and `stockWaterHeated`
  honours it, and any heated paddock heats every herd in `waterSystemStatus`.
  But the live tick's predicate is only
  `herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id)`.
  The 600-cent ice-breaking round and a heated paddock therefore do not raise
  the night's drinkable share, production or survival - while rotation already
  treats the paddock as heated. `effectiveWaterHeated` exists but is called
  only by the husbandry advisory and the winter-ration tool, not the tick.
- Exact fix: make the tick consume one authority. Pass `state`, `clock.day` and
  the seed into `thermalReserveForHerd`/`waterAvailabilityForHerd` and use
  `waterSystemStatus(state, herd, seed, day).heaterEffective`, or extend
  `effectiveWaterHeated` with the clear-day ordinal and call it. Replace the
  "any paddock" branch with a paddock-to-herd lookup.
- Regression, positive: a paid clear round on a frozen day restores the same
  water share as a heater for that day, and a heated paddock suppresses freeze
  in both rotation and tick.
- Regression, negative: without a round or heater the share stays frozen, and
  the round's cost is still charged once.

## SWF-03 - The reserve projection is pinned at 10 C and no freeze window is forecast

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-alerts.ts#RESERVE_REPORT_INPUT`
  (`2642-2646`), `#herdDecisionProjection` (`3627-3634`),
  `#domainObservationAlerts` freeze alert (`1657-1665`),
  `src/farmbench/engine/livestock-reserves.ts#DEFAULT_ALERT_T_MIN_C` (`722`)
- Why: the observation's reserve report is built with `tMinC: 10`, so
  `frozenWaterFraction` is always 0 and the report's "water frozen" /
  "water under one day" branches are unreachable from `get_observation`; only
  `get_herd_status` passes real weather (`foundation.ts:351-371`). The only
  frozen-water alerts are the post-night `water:freeze` (from what the night
  wrote) and `waterOpsAlerts` over checks the agent already ran. No cold/freeze
  window is forecast ahead, unlike the feedlot heat window
  (`observe-alerts.ts:1636-1655`), even though the fraction is deterministic in
  `tMinC`.
- Exact fix: thread `weatherForStateRead(...).tMinC` into
  `RESERVE_REPORT_INPUT`, and add a forecast look-ahead alert when the next
  day's `tMinC` crosses 0 C with `enablingTool: manage_water_ops`. Keep the
  post-night alert as the realised backstop.
- Regression, positive: a -10 C forecast raises "water frozen" with the
  enabling tool before the night tick; a heated herd stays quiet.
- Regression, negative: mild days stay quiet, and the realised `water:freeze`
  alert still fires after a hard night.

## SWF-04 - Freeze-to-usable share has two formulas and the report ignores tested quality

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`
  (`316-327`), `src/farmbench/engine/grazing.ts#paddockWaterShare`
  (`489-497`), `src/farmbench/engine/water-operations.ts#waterSystemStatus`
  (`300-306`), `src/farmbench/tools/livestock/registry-livestock.ts` water
  test (`2180-2204`)
- Why: the report and paddock read keep `1 - frozen * 0.9` usable (10% at full
  freeze), while the status gate and the tick deliver `1 - frozen` (0 at full
  freeze). The report also ignores the tested `qualityScore`, nitrate and
  salinity that the tick consumes. In addition, `manage_livestock water
  action:test` accepts caller `nitratePpm`/`salinityPpt` (defaults 12 ppm /
  0.4 ppt) and writes the derived quality into state, so the quality that
  drives mortality can be asserted rather than derived.
- Exact fix: export one
  `usableWaterShare({ tMinC, heated, qualityScore })` from
  `livestock-reserves.ts` and call it from `reserveQualityReport`,
  `paddockWaterShare`, `waterSystemStatus` and the tick. Keep the 0.9 discount
  only if documented as a separate intake curve. Derive water-test analytes
  from persisted state (or mark them echoed).
- Regression, positive: observation, rotation gate and tick agree on drinkable
  litres for the same weather, heater and quality state.
- Regression, negative: an unheated trough at -15 C still reports 0 usable in
  the gate, and a heated trough still reports full supply.

## SWF-05 - Heater economics are degenerate: sticky heat, no operating cost, no removal, no pruning

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/water-operations.ts#installTroughHeater`
  (`514-547`), `src/farmbench/tools/livestock/registry-livestock.ts` thaw
  (`2293-2331`), `src/farmbench/engine/livestock-tick.ts` (`316-324`),
  `src/farmbench/engine/state/invariants-extra.ts` (`1218`)
- Why: `waterQuality.heated` is never cleared. A 1,800-cent thaw sets it true,
  a fill carrying the declared `heated` argument sets it true, and the nightly
  tick preserves it while rewriting only `frozenFraction`. That is permanent
  freeze immunity, cheaper than the 3,500-cent heater. The heater has no
  recurring energy or maintenance cost, cannot be uninstalled, and
  `heatedTroughs` is append-only, so sold or dead herds keep slots until the
  16-slot cap.
- Exact fix: make `heated` day-scoped (or expire it at the next night) for thaw
  and fill; charge a published nightly/annual utilities amount per active
  heated trough; add an `uninstall` action that frees the slot; filter
  `heatedTroughs` against live `state.livestock` ids on read/write.
- Regression, positive: heater payback depends on weather and herd value
  rather than being free after one cheap action.
- Regression, negative: an existing heater keeps working for a live herd, and
  no new RNG stream is introduced.

## SWF-06 - Trough round and water-system status use a different weather read than the tick

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/water-operations.ts#waterSystemStatus`
  (`286-289`), `#checkStockWater` (`559-561`), `src/farmbench/engine/livestock.ts`
  (`400-406`), `src/farmbench/engine/weather.ts#weatherForStateRead`
  (`lat.md/weather.md#Daily weather`)
- Why: the tick reads `weatherForRunDay`, which applies the persisted climate
  regime's temperature delta. The trough round and the water-system status call
  raw `dailyWeather(seed, day)`, which knows nothing about the regime or year.
  On a regime-shifted day the frozen fraction shown to the agent (and the
  ice-breaking charge) can differ from the fraction the night settles.
- Exact fix: pass `state.climate` and `state.clock.yearIndex` into
  `waterSystemStatus`/`checkStockWater` and resolve temperature through
  `weatherForStateRead`, exactly as `paddockTMinC` already does.
- Regression, positive: the same day/heater state yields one `tMinC` and one
  frozen fraction across the round, the status read, the rotation read and the
  tick.
- Regression, negative: neutral-regime days are unchanged.

## SWF-07 - `waterFreezeFraction` jumps at exactly 0 C and makes 0 C count as frozen

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`
  (`102-112`), `src/farmbench/engine/water-operations.ts#checkStockWater`
  (`561-562`)
- Why: at exactly 0 C the curve returns 0.25 while at 0.1 C it returns 0.
  `checkStockWater` uses `clear = frozen < 0.25`, so exactly 0 C is treated as
  frozen: it posts a frozen notice and charges ice-breaking at the freezing
  point. The rotation refusal crosses 0.5 at -2.5 C for the same curve.
- Exact fix: make the band continuous, e.g.
  `tMinC < 0 ? min(1, (-tMinC / 5) * 0.5 + 0.25) : 0`, and treat
  `frozen <= 0.25` as clear in `checkStockWater`.
- Regression, positive: no cliff at the freezing point, and a 0 C round is
  clear.
- Regression, negative: values at or below -5 C are unchanged.

## SWF-08 - Rotation weather fallback treats an unavailable read as a warm day

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/housing.ts#paddockTMinC` (`73-87`)
- Why: `weatherForStateRead(...)?.tMinC ?? 10` silently disables the
  frozen-water refusal when the weather read is unavailable, and a
  caller-supplied `tMinC` is ignored (echoed in `ignoredArgs`), so the agent
  cannot correct it.
- Exact fix: fail closed with an explicit `WEATHER_UNAVAILABLE` code and an
  enabling tool, or surface the assumption in tool data instead of defaulting
  to thaw.
- Regression, positive: a missing weather read cannot authorize entry onto a
  frozen paddock.
- Regression, negative: normal seeded runs resolve a temperature and behave
  exactly as today.

## SWF-09 - Trough-check history compares day-of-year only, so checks go stale across years

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage`
  (`1881-1901`), `src/farmbench/engine/water-operations.ts#StockWaterRecord`
  (`96-103`)
- Why: `StockWaterRecord` stores `day` but no `yearIndex`, and
  `stockWaterOutage` filters `entry.day <= day` and compares
  `herd.stockWaterClearDay !== day`. In year 2 the same day-of-year can
  resurrect a year-old frozen check (blocking fills) or a year-old clear stamp
  (spuriously clearing the outage).
- Exact fix: persist `yearIndex` on `StockWaterRecord` and on
  `stockWaterClearDay` (or a crop-day ordinal), and compare ordinals everywhere
  the round, the outage gate and the tick read them.
- Regression, positive: a stale check from a previous year no longer gates or
  clears the current day.
- Regression, negative: same-year rounds behave exactly as today.

## NEW - Default herds carry no waterQuality record

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/scenario.ts` (`236`), `src/farmbench/engine/observe-views.ts`
  (`3572-3594`), `src/farmbench/engine/livestock-tick.ts` (`316-324`),
  `src/farmbench/engine/livestock-tick-helpers.ts` (`217`)
- Why: starting herds get `waterReserveL: 0` but no `waterQuality`, so the
  observation omits `frozenFraction`, `drinkableWaterL`, `heaterEffective` and
  the `water:freeze`/`WATER_AVAILABILITY_LOW` notices, while the tick still cuts
  intake by the freeze fraction. The agent is blind to a loss that is being
  applied.
- Exact fix: initialize `waterQuality` (quality 1, frozen 0, heated false) for
  every herd at scenario build, or make the notices and observation project
  from the computed availability when the record is absent.
- Regression, positive: a fresh herd shows its freeze share and receives the
  low-availability notice on a cold night.
- Regression, negative: herds that already have a record are unchanged.

## Prior-run reconciliation

The earlier run's nine findings were re-checked against current source: SWF-01
to SWF-09 above all still reproduce (SWF-02's shared authority exists but does
not reach the tick, so it is not resolved). The prompt's "current
implementation notes" claim that the rotation tool defaults `tMinC` to 10 and
that there is no proactive frozen-water alert: the rotation default survives
only as the `?? 10` fallback (SWF-08, since `paddockTMinC` now reads weather),
and a post-night `water:freeze` alert does exist (`observe-alerts.ts:1657-1665`)
but no forecast-driven one does (SWF-03). The new waterQuality-absence item is
added above.
