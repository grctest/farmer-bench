# Findings and fixes — silo-heating warm-wet-grain farmer

Counts: Critical 0, High 0, Medium 3, Low 1. Each finding cites current source.

## FB-SH-01 [Medium] — `silo_heating` event is a proposal with no live caller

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

## FB-SH-02 [Medium] — Night predicate hardcodes 25 C while the readout uses lot temperature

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

## FB-SH-03 [Medium] — Aeration does not feed the heating predicate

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

## FB-SH-04 [Low] — Grain temperature is not exposed in the lot readout

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts:167-211`.
- **Why:** Only the boolean heating flag is published; the agent cannot see the
  temperature used to decide it, making threshold crossings unpredictable.
- **Exact fix:** Add `grainTemperatureC: lot.grainTemperatureC ?? 25` to the
  grain lot row.
- **Positive regression:** readout shows the temperature and flag together.
- **Negative regression:** missing temperature → shows the 25 C default, no throw.
