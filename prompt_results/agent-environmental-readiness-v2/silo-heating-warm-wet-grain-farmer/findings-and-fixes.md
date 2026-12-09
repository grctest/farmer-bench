# Findings and fixes — silo-heating warm-wet-grain farmer

Counts: Critical 0, High 0, Medium 3, Low 1. Each finding cites current source.

Enhanced counts (original -> enhanced): Medium 3 -> 2, Low 1 -> 2, plus 1 invalidated (FB-SH-03); 1 new finding. See the enhancement pass summary at the end.

## FB-SH-01 (Medium -> Low) - `silo_heating` event is a proposal with no live caller

- **Evidence class:** source-verified / committed-artifact.
- **File/symbol:** `src/farmbench/engine/storage-logistics.ts:1048`
  (`siloHeatingRiskLots`), `:1091-1112` (`SILO_HEATING_EVENT_PROPOSAL`).
- **Why:** The event row is never added to the events catalog (no `silo_heating`
  in any JSON or `events.ts`), and `siloHeatingRiskLots` is referenced only by
  the proposal comment and a unit test. A helper with no live caller is not an
  implemented loop. The notice and the loss still agree, but the "event gate"
  claimed in the stage-5 lens does not roll.
- **Exact fix:** Either implement the event (add the catalog row and gate the
  roll on `siloHeatingRiskLots(inventory, PROVISIONAL_WARM_GRAIN_TEMP_C)`) or
  delete `siloHeatingRiskLots` and `SILO_HEATING_EVENT_PROPOSAL` and mark the
  event as out of scope.
- **Positive regression:** warm wet lot present → event can fire and notice
  matches loss.
- **Negative regression:** dry, cool, short-held lots → no event, no loss.
- **Re-verified:** `src/farmbench/engine/storage-logistics.ts:1048-1073` is still the only definition of `siloHeatingRiskLots`; `SILO_HEATING_EVENT_PROPOSAL` is at `:1091-1112`; grep for `silo_heating` across `src/farmbench` finds only the proposal text at `storage-logistics.ts:1076-1111`, with no event catalog row (`src/farmbench/catalog/data/events/events.json` has no silo/heating row). (source-verified)
- **Severity correction:** downgraded from Medium to Low. The agent-facing heating consequence is live without the event: `src/farmbench/engine/market-system.ts:550-596` debits bushels and emits the priced `SILO_HEATING` notice. The unused proposal is internal helper drift, not a dead advertised capability.
- **Fix assessment:** Valid as written, but prefer the delete option unless the event is genuinely wanted; if implemented, the proposal's `annual_probability: 0.5` must be a conditional-on-gate probability or the event can still miss a heating year. Regression to add: a heating lot with the event implemented always produces an event in the same year the loss notice fires.

## FB-SH-02 (Medium, scope corrected) - Night predicate hardcodes 25 C while the readout uses lot temperature

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/market-system.ts:458,555`
  (`PROVISIONAL_WARM_GRAIN_TEMP_C = 25`) vs
  `src/farmbench/engine/observe-views-slices.ts:169`
  (`lot.grainTemperatureC ?? 25`), field at `state/storage-state.ts:83`.
- **Why:** Bins carry a real `grainTemperatureC` (stamped from air temperature,
  `storage-logistics.ts:106`). The readout uses it, the Night loss does not. A
  lot at 18 C can show "heating" in observation while the Night predicate at
  25 C disagrees (or vice versa), so the notice and loss can diverge from what
  the agent sees.
- **Exact fix:** In `market-system.ts`, replace the constant with
  `lot.grainTemperatureC ?? PROVISIONAL_WARM_GRAIN_TEMP_C` and use the same
  value in `applyStorageCombustionNight`.
- **Positive regression:** lot at 18 C, wet, long-held → Night and readout agree
  (no heating).
- **Negative regression:** lot at 30 C, wet, long-held → both report heating.
- **Re-verified:** `src/farmbench/engine/market-system.ts:458` still declares `PROVISIONAL_WARM_GRAIN_TEMP_C = 25` and `:553-555` passes it; `src/farmbench/engine/observe-views-slices.ts:169` still calls `grainStorageRiskReadout(lot, lot.grainTemperatureC ?? 25)`. (source-verified)
- **Scope correction:** the same 25 C assumption is duplicated at `src/farmbench/engine/infrastructure-assets.ts:2804-2809` (co-storage heating contagion) and `src/farmbench/engine/forage.ts:321` (silage heating). A fix only in `market-system.ts` would leave the contagion notice disagreeing with the Night loss.
- **Improved fix:** Introduce one `heatingTemperatureC(lot)` reader (or extend `siloHeatingRiskLots`) and use it in `market-system.ts`, `infrastructure-assets.ts` and `forage.ts`. Caveat: `grainTemperatureC` is only stamped at bin entry (`src/farmbench/engine/storage-logistics.ts:106`; no other writer in `src/farmbench`), so replacing the constant with it makes the predicate read a possibly year-old entry temperature. Either refresh it from ambient air on the Night pass or keep the provisional constant but publish its origin; do not silently switch to a stale field. Also correct the stale doc at `storage-logistics.ts:1043-1047` ("Lots carry no temperature probe") since `InventoryLotState.grainTemperatureC` exists (`src/farmbench/engine/state/storage-state.ts:83`). Regression: positive - lot at 18 C, wet, long-held is not heating in readout, market loss or contagion; negative - lot at 30 C, wet, long-held is heating in all three and the notice's realized cents still equal the bushels removed.

## [INVALIDATED] FB-SH-03 - Aeration does not feed the heating predicate

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/market-system.ts:550-558`.
- **Why:** The readout points the agent to `manage_storage` when heating, but
  the Night predicate reads only moisture, the 25 C constant and holding hours.
  `storageQuality.ventilationOn` is never consulted, so aeration alone cannot
  clear the flag.
- **Exact fix:** Include ventilation in the predicate, e.g. treat
  `ventilationOn === true` as lowering the effective temperature or moisture,
  or have aeration reduce `wetHoldingHours` overnight.
- **Positive regression:** heating lot with aeration on → flag clears or loss
  drops.
- **Negative regression:** heating lot with aeration off → unchanged.
- **Invalidation reason (enhancement pass):** grain aeration is `manage_storage action=aerate` → `aerateStorage` (`src/farmbench/tools/registry/storage.ts:1226-1274`) → `aerateGrainLot` (`src/farmbench/engine/drying.ts:1712-1839`), which lowers the lot's persisted `moisturePct` - one of the three inputs of `siloHeatingRisk`. So aeration can clear the heating flag through moisture. `storageQuality.ventilationOn` is a root-cellar field (`src/farmbench/engine/state/storage-state.ts:260-265`) and root lots are skipped by the grain heating path (`src/farmbench/engine/market-system.ts:505-507`), so the cited flag is not the grain aeration control. The original evidence ("aeration sets ventilationOn for root lots") conflated two systems.
- **What remains true:** the heating predicate does not read an explicit aeration flag; its effect is indirect via moisture. FB-SH-02 still covers the temperature divergence.

## FB-SH-04 [Low] — Grain temperature is not exposed in the lot readout

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts:167-211`.
- **Why:** Only the boolean heating flag is published; the agent cannot see the
  temperature used to decide it, making threshold crossings unpredictable.
- **Exact fix:** Add `grainTemperatureC: lot.grainTemperatureC ?? 25` to the
  grain lot row.
- **Positive regression:** readout shows the temperature and flag together.
- **Negative regression:** missing temperature → shows the 25 C default, no throw.
- **Re-verified:** `src/farmbench/engine/observe-views-slices.ts:167-211` still publishes `wetHoldingHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected` and `siloHeatingRisk` but not `grainTemperatureC`; the temperature is only an input at `:117` and `:169`. (source-verified) Coordinate this fix with FB-SH-02: publishing a value that is only stamped at bin entry would expose a stale number unless the temperature is refreshed first.

## New findings (enhancement pass)

### NEW-01 [Medium] - Readout and co-storage contagion omit the wet-bin gate the Night loss uses

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/market-system.ts:549-558` (Night loss requires `lot.wetHoldingLimitHours !== undefined`), versus `src/farmbench/engine/observe-views-slices.ts:167-170` → `src/farmbench/engine/drying.ts:1370-1372` (readout) and `src/farmbench/engine/infrastructure-assets.ts:2803-2810` (contagion).
- **Why:** Three callers evaluate the same `siloHeatingRisk` predicate with different preconditions. Only the Night loss requires a wet-bin clock; the observation readout flags any moist lot above the temperature/holding thresholds, and the contagion pass flags lots with no wet-holding limit at all (defaulting missing moisture to 14). An agent can therefore see `siloHeatingRisk: true` and a "heating lot is warming co-stored lots" notice on a lot that will never be debited, or vice versa. The contagion pass also adds +6 wet-holding hours to co-stored lots, which can push them across the Night threshold - a real state mutation driven by the looser predicate.
- **Fix:** Extract one `heatingRiskForLot(lot, temperatureC)` helper that owns the `wetHoldingLimitHours`/stored gate and the temperature source, and call it from all three paths (see FB-SH-02 for the temperature reader). Regression: positive - a moist lot with no wet-holding clock is not heating in the readout, the contagion pass or the Night loss; negative - a lot with a wet-holding clock over the thresholds is heating in all three and its co-stored mates still gain the contagion hours.

## Enhancement pass summary

- FB-SH-01 - **Corrected** (Medium -> Low): confirmed dead proposal; severity lowered because the priced notice and bushel loss are live without it.
- FB-SH-02 - **Corrected** (Medium, scope): confirmed 25 C hardcode, extended to `infrastructure-assets.ts:2804-2809` and `forage.ts:321`; fix improved with the stale-`grainTemperatureC` caveat.
- FB-SH-03 - **Invalidated**: grain aeration lowers `moisturePct` via `aerateGrainLot`, so it does feed the predicate; the cited `ventilationOn` is a root-cellar field.
- FB-SH-04 - **Confirmed** (Low).
- NEW-01 - **New** (Medium).
- Needs-runtime: the warm-wet vs aerated profit counterfactual; runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB-SH-01 | Low | OPEN | `siloHeatingRiskLots` still has no live caller and `events.json` has no `silo_heating` row; only the staged proposal at `storage-logistics.ts:1075-1112`. No register fix (FIX-HEAT-SPLIT covers crop heat-kill, not grain heating). |
| FB-SH-02 | Medium | OPEN | `market-system.ts:458,555` still hardcodes 25 C for the Night predicate while `observe-views-slices.ts:169` reads `lot.grainTemperatureC ?? 25`. No register fix. |
| FB-SH-04 | Low | OPEN | `observe-views-slices.ts:167-211` still publishes no `grainTemperatureC`, only the derived heating flag. No register fix. |
| NEW-01 | Medium | OPEN | `market-system.ts:549-558` requires `wetHoldingLimitHours`; the readout (`observe-views-slices.ts:169`) and contagion pass (`infrastructure-assets.ts:2803-2810`) do not, and contagion adds +6 wet hours. No register fix. |

FB-SH-03 was invalidated in the enhancement pass (grain aeration lowers `moisturePct`, so it does feed the predicate) and carries no closure disposition.
<!-- closure-pass:end -->
