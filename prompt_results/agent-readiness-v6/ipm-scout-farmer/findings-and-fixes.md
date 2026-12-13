# Findings and fixes - IPM threshold scout

## IPM-01 - Medium - Threshold decision is not re-checked when a spray is activated or resumed

- **Evidence class:** source-verified.
- **Where:** `sprayThresholdBlock` is called only from `spray_field` (`src/farmbench/tools/registry/field-work.ts:417`); activation (`src/farmbench/tools/registry-work-order-activation.ts:725`) and resume (`src/farmbench/tools/registry/scheduler.ts:1297-1400`) run only label/weather/resource checks.
- **Why:** `SPRAY_SCOUT_FRESHNESS_DAYS = 45` (`field-work-resistance.ts:18`). A spray booked with a fresh above-threshold read can be paused by weather and resumed weeks later, after the scout expired or after a newer below-threshold read. The gate that gives the persona its whole edge is only enforced at booking.
- **Fix:** call `sprayThresholdBlock(state, order.fieldId, order.effectData?.productId)` in the activation/resume path for `spray` orders before binding capacity, returning the same `ENABLING_TOOL_REQUIRED` / `BELOW_ACTION_THRESHOLD` / `RESISTANCE_LIMIT` codes.
- **Positive regression:** book a spray on a fresh treat read, re-scout below threshold, activate → expect `BELOW_ACTION_THRESHOLD`, no machine or operator bound, no inventory consumed.
- **Negative regression:** fresh above-threshold scout → activation succeeds and completion consumes the same product once.

## IPM-02 - Medium - Zone-scoped scout persists a field-level pressure record

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/field-work.ts:709-756` (zone scope and `pressureOverride`), `:930-946` (record without a zone field).
- **Why:** `scout_field zoneId=...` replaces all three pressure components with the zone's values and writes one field-history entry. `sprayThresholdBlock` (`field-work-resistance.ts:118-221`) and `pestObservationAlerts` (`pests.ts:634-700`) read that entry as whole-field truth, so a hot zone can justify spraying the whole field and a cool zone can block a justified whole-field spray.
- **Fix:** persist `zoneId` on the scouting entry and either require a whole-field entry for the spray gate or map zone coverage to the sprayed area.
- **Positive regression:** scout one zone at high pressure, attempt a whole-field spray → refused (or restricted to that zone), and the alert names the zone.
- **Negative regression:** whole-field scout above threshold → spray allowed and the alert names the field.

## IPM-03 - Low - Alert uses a 7-day peak while the booking gate uses the latest read

- **Evidence class:** source-verified.
- **Where:** `pestScoutingAccumulatedPressure` (`pests.ts:249-275`) with `PEST_SCOUTING_WINDOW_DAYS = 7` (`:25`) feeds `pestObservationAlerts` (`:634-700`); `sprayThresholdBlock` reads only the newest matching record (`field-work-resistance.ts:164-221`).
- **Why:** after a high read followed by a low re-scout, the alert still says "exceeds the economic threshold; scout_field then spray_field" while the gate refuses with `BELOW_ACTION_THRESHOLD`, or the reverse when the latest record lacks a treatment block. Contradictory guidance is material friction.
- **Fix:** have the alert evaluate the same latest treatment/pressure decision as the gate (or include the peak's day and a "latest read below threshold" qualifier).
- **Positive regression:** high read on day 10, low read on day 11 → no spray alert on day 11.
- **Negative regression:** high read on day 10 with no newer read → alert persists for 7 days.

## IPM-04 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Fix:** restore the maps or point the prompts at the current documents.
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## IPM-05 - Low - Scouting-history pressure ignores the weather input used at settlement

- **Evidence class:** source-verified.
- **Where:** `scout_field` calls `pestPressureComponents` with no options (`field-work.ts:745-751`); harvest settlement passes `{ weather: pestWeatherInputFor(localWeather) }` (`agronomy.ts:1625-1637`).
- **Why:** the recorded `pressure` (consumed by alerts and the fallback threshold block) can diverge from the pressure that settles the loss, and from the advisory `epidemiology` block in the same tool result, which uses live weather.
- **Fix:** pass the field weather input into the scout's `pestPressureComponents` call, the same way settlement does.
- **Positive regression:** on a wet day the recorded pressure equals the advisory's component pressures within the noise band.
- **Negative regression:** on a dry day both remain at the seeded baseline.

## Notes

- H-40-1 does not reproduce as stated and is not carried as a finding: `pestDegreeDayPressure` has live callers and stand infection is persisted by the crop-zone path through `diseaseInfectionPressure`; the advisory-only role is documented design.
- No Critical or High finding: no dead advertised capability, money mint or state corruption was established.
- All runtime behaviour is not re-probed.
