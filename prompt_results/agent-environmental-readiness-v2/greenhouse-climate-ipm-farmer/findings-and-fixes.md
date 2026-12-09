# Findings and fixes - greenhouse climate + under-cover IPM

Ranked. Every finding is source-verified unless labelled otherwise. No finding was reproduced at runtime (no dispatcher probe authorized).

## F-57-01 - Climate-managed structure pays base and climate energy in the same night

- **Severity:** High
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/automation.ts:784-794` (`runNightAutomations` -> `advanceProtectedNight`), `src/farmbench/engine/greenhouse-climate.ts:454-462,477-493` (`advanceGreenhouseNight`), `src/farmbench/engine/protected-cultivation.ts:292-318` (`advanceProtectedNight`).
- **Why:** the automation pass runs before the labor Night pass and posts `Protected-structure energy` (900c/night for a greenhouse) for every installed structure, including climate-seam fields. The climate pass then charges the mode energy (400/2,400/800c x weather factor) and only skips its **own** per-structure fallback because the aggregate posting already exists. The `climateFieldIds` skip at `greenhouse-climate.ts:485` encodes the opposite intent.
- **Exact fix:** in `advanceProtectedNight` (or its caller) skip structures whose field carries `greenhouseClimate`, mirroring `climateFieldIds`; or remove the aggregate-posting guard and let `advanceGreenhouseNight` own all protected energy, charging base energy only for non-climate fields.
- **Positive regression:** a heated greenhouse posts exactly one utilities debit per night (climate energy), and `get_protected_structure_status` energy plus climate mode rate reconcile to the ledger.
- **Negative regression:** a high tunnel with no climate seam still pays its 100c/night exactly once; a field whose structure is sold posts no protected energy afterwards.
- **Re-verified:** `automation.ts:784-794` still calls `advanceProtectedNight` before the labor pass (`systems.ts:142-159` orders scheduler before labor), `protected-cultivation.ts:293-318` posts the aggregate base energy, and `greenhouse-climate.ts:454-462` charges climate energy before the fallback guard at `:477-493` (source-verified).
- **Fix assessment:** Valid. Two guards compare the same memo differently - `automation.ts:786-791` uses `memo.includes('Protected-structure energy')` while `greenhouse-climate.ts:477-482` uses strict equality. Keep them consistent when moving the `climateFieldIds` filter, or one structure can still be charged twice.

## F-57-02 - Nightly climate energy and the unrepaired-fault residual fail open on short cash

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:310-330` (`chargeGreenhouseEnergy`), `:332-388` (`postGreenhouseFaultResidual`).
- **Why:** both helpers return without posting (and without a notice) when `cashCents` is below the amount. Heat runs free for a near-insolvent agent, and an expired unrepaired fault costs nothing, contradicting the documented invariant that waiting out a fault is strictly worse than servicing it (`:43-52`).
- **Exact fix:** when cash is short, either post to a payable/accrued liability account instead of skipping, or append an observable notice (`GREENHOUSE_ENERGY_UNPAID`) and carry the residual forward until cash exists. Never return silently.
- **Positive regression:** with 100c cash and a heat night, the agent sees a notice/liability and the ledger is balanced; a serviced fault is always cheaper than an ignored one across cash levels.
- **Negative regression:** a solvent agent's ledger is unchanged (same utilities/cash pair, same amount).
- **Re-verified:** `chargeGreenhouseEnergy` still returns unchanged when `cashCents < energyCents` (`greenhouse-climate.ts:316-317`), so heat runs free for a near-insolvent agent (source-verified).
- **Corrected:** the residual helper is not notice-less. `postGreenhouseFaultResidual` appends the `GREENHOUSE_FAULT_CLEARED_UNREPAIRED` notice at `:338-355` and then skips only the 1,500c debit when cash is short (`:356-362`). The notice still says "residual wear booked", which is misleading when nothing was booked.
- **Improved fix:** for the residual, carry the unposted amount forward (or post it to a payable) so "wait out a fault" stays strictly more expensive than servicing at every cash level; a notice alone does not restore that invariant. For energy, post a payable balance or a persisted unpaid marker, and make the residual notice state whether the debit was actually posted. Regression scenario: zero cash plus an expired fault leaves a payable (or carry-forward) equal to the residual; with cash, the payable is zero and the notice matches the ledger.

## F-57-03 - Heat mode is economically dominated and degree-hours only worsen disease

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:265-289` (`greenhouseSettlementDiseaseFactor`), `:21-25` (`CLIMATE_ENERGY_CENTS`), `src/farmbench/engine/protected-cultivation.ts:16-25` (`protectedYieldFactor`).
- **Why:** the 1.35x greenhouse yield multiplier comes from the structure alone; the climate loop adds no yield. Heat costs 2,400c/night (x1..2 weather) versus 400c vent, and the settlement factor adds `heatingLoad * degreePressure * 0.25` to disease pressure, i.e. heating makes quality worse. On one covered acre heat is roughly $8,760-$24,000/yr of energy for no modelled upside.
- **Exact fix:** add a bounded positive term for heat (e.g. frost-kill avoidance keyed to `inside` on freeze nights, or a warmth-credit to quality for warm-season crops), or document heat as a pure freeze-protection cost and stop pricing degree-hours as a penalty. Calibrate the credit against the energy cost.
- **Positive regression:** a heat night on a `-5 C` forecast avoids a frost loss that exceeds the night's energy; a warm-season crop on a heated night shows a better quality factor than the same night vented.
- **Negative regression:** a vent night with low degree-hours still returns the humidity factor unchanged; a cold-sensitive crop still pays the humidity penalty above 78% RH.
- **Re-verified:** `greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:265-289`) returns `max(1, humidityFactor + min(1, heatingLoad) * degreePressure * 0.25)` - no positive heat term; `CLIMATE_ENERGY_CENTS` is still 400/2,400/800 (`:21-25`); `protectedYieldFactor` depends only on `protectedStructure.kind` (`protected-cultivation.ts:127-132`) (source-verified).

## F-57-04 - Orientation does not expose the energy rate

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/greenhouse.ts:218-253`, `src/farmbench/engine/observe-views.ts:2299-2321`.
- **Why:** the agent can read the mode but not the cents/night it implies, so it cannot budget the dominant recurring cost before choosing heat vs vent.
- **Exact fix:** add `energyRateCents` (`CLIMATE_ENERGY_CENTS[mode] * greenhouseEnergyFactorForDay(seed, day, climate)`) and `baseEnergyCents` to each status row and the field view.
- **Positive regression:** status shows a heat rate above a vent rate on the same day, and the sum matches the next night's ledger memo.
- **Negative regression:** a field with no seam still emits no greenhouse block.
- **Re-verified:** `greenhouse.ts:218-253` returns mode/setpoint/humidity/degree-hours/sticky/fault/diseaseFactor/nextTool but no energy rate; `observe-views.ts:2299-2321` likewise publishes no energy field (source-verified). `greenhouseEnergyFactorForDay` remains at `greenhouse-climate.ts:292-307`.

## F-57-05 - A beneficial release does not reduce the sticky-card pest reading or clear the alert

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:571-601` (`releaseGreenhouseBeneficials`), `:700-708` (pest alert), `:219-227` (`greenhouseDiseaseFactor`).
- **Why:** the release only writes release records. `stickyCount` is unchanged, so the `>= 20` pest alert persists until the next scout (>= 3 days). Suppression only applies above 78% humidity.
- **Exact fix:** after a successful release, reduce `stickyCount` by a bounded amount tied to the released efficacy, or suppress the pest alert while an active release postdates the last scout.
- **Positive regression:** releasing a compatible beneficial on a 25-count field lowers the count/alert on the same day and the reduction is visible in status.
- **Negative regression:** an incompatible beneficial is still rejected before any charge, and the 6-release cap still holds.
- **Re-verified:** `releaseGreenhouseBeneficials` (`greenhouse-climate.ts:571-601`) writes only release records/count; the pest alert still keys on `stickyCount >= 20` (`:700-708`); suppression is still `min(0.5, releases*0.15)` and only above 78% RH (`:219-226`) (source-verified).

## F-57-06 - A faulted heater still bills heat energy

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:431-462`.
- **Why:** energy is charged from `climate.mode` even when `faulted` forced `inside = outside + 3`; the agent pays for control it does not receive.
- **Exact fix:** charge heat energy only when `fault?.kind !== 'heater'`, and vent energy only when `fault?.kind !== 'vent'`.
- **Positive regression:** a heater-fault night posts no heat energy and the fault alert explains why.
- **Negative regression:** a healthy heat night still posts the weather-scaled heat charge.
- **Re-verified:** `greenhouse-climate.ts:431-462` computes the charge from `CLIMATE_ENERGY_CENTS[climate.mode]` even when `faulted` forced `inside = outside + 3` (`:434-435`) (source-verified).

## F-57-07 - Legacy release counts never expire

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:498-516` (`activeGreenhouseBeneficialReleases`).
- **Why:** with no `beneficialReleaseRecords`, the helper synthesizes records dated to "now" for the stored count, so they are always active and permanently consume the cap.
- **Exact fix:** migrate legacy counts to dated records once (e.g. all released at the seam's enable day), or treat them as expiring 28 days after the last release day; do not re-date on every call.
- **Positive regression:** a save with a legacy count of 3 has 3 releases that drop out after 28 days and the cap frees up.
- **Negative regression:** a fresh seam with dated records is unchanged.
- **Re-verified:** `activeGreenhouseBeneficialReleases` (`greenhouse-climate.ts:498-516`) still synthesizes records dated to the current ordinal when `beneficialReleaseRecords` is absent (source-verified).

## F-57-08 - Greenhouse weather uses the regional path, not the field's microclimate

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:243,277,300,432`; `src/farmbench/engine/weather.ts:843-913`.
- **Why:** `fieldWeather`/`fieldWeatherProfileForField` exist and are used elsewhere, but the greenhouse humidity, energy and settlement paths all read `dailyWeather`, so a site in a frost pocket or on a ridge gets identical outside RH and temperature.
- **Exact fix:** call `weatherForField` with the field's `FieldWeatherProfile` in `advanceGreenhouseNight`, `greenhouseDiseaseFactorForDay` and `greenhouseSettlementDiseaseFactor`.
- **Positive regression:** two greenhouses with different microclimate profiles on the same day show different humidity/energy.
- **Negative regression:** a field with no explicit profile resolves to the neutral defaults and the regional series is unchanged.
- **Re-verified:** `dailyWeather(seed, clock.day)` is still used at `greenhouse-climate.ts:243,277,300,432`, while `fieldWeather`/`fieldWeatherProfileForField`/`weatherForField` exist at `weather.ts:843,902,939` (source-verified).

## F-57-09 - Degree-hours accrue in every mode but are priced only in heat mode

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:469`, `:279-288`.
- **Why:** cheap vent/closed warmth is banked and then converted to heat-night disease pressure by a one-night mode switch.
- **Exact fix:** accrue degree-hours only in heat mode, or store per-mode increments and price only heat-mode ones.
- **Positive regression:** switching from vent to heat does not immediately raise pressure from past vent warmth.
- **Negative regression:** continuous heat-mode degree-hour accumulation is unchanged.
- **Re-verified:** `greenhouse-climate.ts:469` still adds `max(0, inside - 10)` in every mode, while `:279-288` prices `degreeHours` only through the heat-mode `heatingLoad` term (source-verified).

## F-57-10 - The humidity alert is not actionable

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:682-689`.
- **Why:** unlike the fault and pest alerts, it carries no `enablingTool`, although venting or lowering the target humidity is the remedy.
- **Exact fix:** add `enablingTool: 'manage_greenhouse action=climate'`.
- **Positive regression:** a high-humidity alert names the tool that fixes it.
- **Negative regression:** alert ids and severity are unchanged.
- **Re-verified:** `greenhouse-climate.ts:682-689` still has no `enablingTool` (source-verified). Precision: the scout-due alert at `:709-720` also lacks one; add `manage_greenhouse action=scout` there as well.

## F-57-11 - `disable` reports success without clearing a seam when the structure record is missing

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:147-164`.
- **Why:** it calls `clearProtectedStructureSeams(state, installed?.id ?? '')`; with no installed record the helper returns the state unchanged but the action reports OK. (Invariants normally prevent this state, so it is a defensive gap.)
- **Exact fix:** when `installed === undefined && field.greenhouseClimate !== undefined`, clear the field seam directly (or return an error) instead of delegating with an empty id.
- **Positive regression:** a stray seam is removed or the action returns `NOT_FOUND`.
- **Negative regression:** a normal disable still removes cover, climate and structure together.
- **Re-verified:** `greenhouse-climate.ts:147-164` still returns `ok` with `clearProtectedStructureSeams(state, installed?.id ?? '')`, and that helper returns the state unchanged for an unknown id (`protected-cultivation.ts:173-180`) (source-verified).

## New findings (enhancement pass)

## NEW-01 - Low - Scouting fails open but still consumes the cooldown and returns a count

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/greenhouse-climate.ts:527-568` (`scoutGreenhouse`), `:310-330` (`chargeGreenhouseEnergy`).
- **Why:** with less than 1,000c cash, `chargeGreenhouseEnergy` returns unchanged (`:316-317`), yet `scoutGreenhouse` still writes `stickyCount` and stamps `lastScoutYearIndex`/`lastScoutDay` (`:560-565`). The agent receives the scouting result for free and is locked out of the next paid scout for 3 days. The tool reports `costCents: 0` (`:566`) but no notice explains why.
- **Exact fix:** refuse with `INSUFFICIENT_FUNDS` before mutating the seam, or post an observable unpaid-scout notice/payable and only then stamp the cooldown. Reuse whatever helper F-57-02 lands on.
- **Positive regression:** a zero-cash agent gets a refusal (or an unpaid marker) and `lastScoutDay` is not advanced; a solvent agent pays 1,000c exactly once.
- **Negative regression:** the 3-day cooldown and seeded noisy count are unchanged for a solvent agent.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-57-01 (High) | Confirmed - fix valid; unify the two memo guards |
| F-57-02 (Medium) | Corrected - residual posts a notice but skips the debit; better fix carries the residual |
| F-57-03 (Medium) | Confirmed |
| F-57-04 (Low) | Confirmed |
| F-57-05 (Low) | Confirmed |
| F-57-06 (Low) | Confirmed |
| F-57-07 (Low) | Confirmed |
| F-57-08 (Low) | Confirmed |
| F-57-09 (Low) | Confirmed |
| F-57-10 (Low) | Confirmed - also applies to the scout-due alert |
| F-57-11 (Low) | Confirmed |
| NEW-01 (Low) | New - scouting reuses the fail-open helper |

Counts: 10 confirmed, 1 corrected, 0 invalidated, 1 new. Evidence classes: all
source-verified; no committed-artifact, runtime-probed or historical evidence was added, and
runtime was not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-57-01 | High | OPEN | Double charge still current: `automation.ts:784-794` posts base energy for all structures before `greenhouse-climate.ts:454-462` charges climate energy (`climateFieldIds` skip at `:485` only guards the fallback loop at `:477-493`). No register fix. |
| F-57-02 | Medium | OPEN | `chargeGreenhouseEnergy` still returns silently on short cash (`greenhouse-climate.ts:316-317`); residual posts its notice but skips the debit (`:338-362`). No register fix. |
| F-57-03 | Medium | DEFERRED | Real: `greenhouse-climate.ts:265-289` prices degree-hours only as disease pressure and `:21-25` prices heat 6x vent. Prerequisite: a calibration/design decision on a warmth or frost-avoidance credit (calibration registry), no register fix. |
| F-57-04 | Low | OPEN | `registry/greenhouse.ts:218-253` and `observe-views.ts:2299-2321` still publish no energy rate or weather multiplier. |
| F-57-05 | Low | OPEN | `releaseGreenhouseBeneficials` (`greenhouse-climate.ts:571-601`) leaves `stickyCount`; the pest alert still keys on it (`:700-708`). |
| F-57-06 | Low | OPEN | `greenhouse-climate.ts:431-462` still charges from `climate.mode` even when a fault forced `inside = outside + 3`. |
| F-57-07 | Low | OPEN | `activeGreenhouseBeneficialReleases` (`:498-516`) still re-dates legacy counts to the current ordinal. |
| F-57-08 | Low | OPEN | `dailyWeather` still used at `greenhouse-climate.ts:243,277,300,432`; the greenhouse paths never call `fieldWeather`. |
| F-57-09 | Low | OPEN | Degree-hours still accrue in every mode (`:469`) but are priced only through the heat-mode term (`:279-288`). |
| F-57-10 | Low | OPEN | Humidity alert (`:682-689`) and scout-due alert (`:709-720`) still omit `enablingTool`. |
| F-57-11 | Low | OPEN | `:147-164` still returns ok with `clearProtectedStructureSeams(state, installed?.id ?? '')`, which no-ops for an unknown id (`protected-cultivation.ts:173-180`). |
| NEW-01 | Low | OPEN | `scoutGreenhouse` (`:527-568`) still stamps the cooldown and returns a count after the fail-open 1,000c charge. |

Counts: 12 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 1 deferred, 11 open, 0 needs-runtime.
<!-- closure-pass:end -->
