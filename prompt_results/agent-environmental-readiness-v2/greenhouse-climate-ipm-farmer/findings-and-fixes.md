# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md`.

Method: `source-verified` reads of `src/` and `lat.md/`, plus fixed-seed (1) dispatcher/engine probes stored under `probes/`. Findings are ordered by severity.

## F1 — HIGH (blocker): Night tick rewinds the clock with a protected structure

**Location:** `src/farmbench/engine/automation.ts:884-894` (`runNightAutomations`), calling `src/farmbench/engine/protected-cultivation.ts:400` (`advanceProtectedNight`).

**Observed:** On a tick where `context.completedClock.phase === 'night'`, `runTick` advances the clock to the next morning, then `runNightAutomations` calls
`next = advanceProtectedNight({ ...next, clock });`
`advanceProtectedNight` builds its returned state from that input, so the state clock is overwritten with the completed (Night) clock. The branch only skips when an exact `Protected-structure energy` posting exists for that day/phase. A climate-enabled greenhouse posts `Greenhouse energy: <fieldId>` instead (`greenhouse-climate.ts:546`), so the guard never matches and the clock revert happens on every Night.

**Evidence:** `probes/probe-night-clock-stall.seed1.out`:
- climate disabled: `day1 afternoon → evening → night → day2 morning`;
- climate enabled: `day1 afternoon → evening → night → night → night → night`, with repeated 4,800¢ `Greenhouse energy: F-001` postings.

**Impact:** A farm with a climate-enabled greenhouse cannot leave the first Night. Every `end_phase` re-runs the Night pass, re-charges energy and drifts humidity again. A 365-day season is impossible; this blocks the entire lens. The same bug also forces an extra `end_phase` for non-climate protected structures.

**Fix (minimal):** Preserve the ticked clock across the call in `automation.ts`:
```ts
const tickedClock = next.clock;
next = { ...advanceProtectedNight({ ...next, clock }), clock: tickedClock };
```
Or change `advanceProtectedNight(state, clock = state.clock)` to take a separate billing clock and never write it back. Also add a regression test that builds and enables a greenhouse, runs `endPhase` from evening, and asserts the clock reaches the next morning with exactly one `Greenhouse energy:` posting for the Night.

## F2 — HIGH: Unpaid Night climate energy fails open

**Location:** `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergyOrNotice` (`:346`) and `#advanceGreenhouseNight` (`:470-555`).

**Observed:** When cash is below the mode bill, the Night emits `GREENHOUSE_ENERGY_UNPAID` and returns `paid:false`; `chargeGreenhouseEnergy` skips the ledger. `advanceGreenhouseNight` still computes inside temperature/humidity with the requested mode, persists the mode, and only preserves the previous `degreeHours` (`energy.paid ? Math.max(0, inside - 10) : climate.degreeHours`). There is no forced fallback to `closed` or an unpaid balance.

**Evidence:** `probes/probe-short-cash.seed1.out` — cash drained to 0 (consistent ledger), night emits `GREENHOUSE_ENERGY_UNPAID` ("4800 cents due, cash -85000"), posts 0 greenhouse energy, leaves `mode: heat`, `humidityPct: 71.524`.

**Impact:** An agent with temporary cash pressure gets free heat-mode operation and humidity drift with no forced cheaper mode, so the economic pressure the mode-scaled bill is meant to create can be evaded.

**Fix:** In `advanceGreenhouseNight`, when `energy.paid === false`, downgrade the persisted mode to a safe fallback (e.g. `closed`) and compute the next night from that fallback; or record an unpaid balance that is deducted before further heating. Add a test that asserts the fallback mode and that the next bill cannot accrue while unpaid.

## F3 — MEDIUM: Night drift and disease/energy helpers use different weather sources

**Location:** `greenhouse-climate.ts:256` (`greenhouseDiseaseFactorForDay`), `:286` (`greenhouseSettlementDiseaseFactor`), `:309` (`greenhouseEnergyFactorForDay`) all call `dailyWeather(seed, day)`, while `advanceGreenhouseNight` (`:519-524`) uses `weatherForStateRead` (regime + event aware).

**Observed:** On seed 1 year 0 (drought regime) the two differ on **365/365 days**; e.g. day 1 raw RH 82.7 vs live 80.9, raw tMax 9.6 vs live 11.6.

**Impact:** The humidity drift uses drought weather while the disease factor and energy bill use neutral weather; the same field shows inconsistent humidity, disease and cost on the same Night.

**Fix:** Thread a resolved `DailyWeather` through the helpers, e.g. `greenhouseDiseaseFactorForDay(seed, day, climate, weather = dailyWeather(seed, day))`, and pass `weatherForStateRead({ seed, climate: state.climate, yearIndex, day })` from `advanceGreenhouseNight`, the `manage_greenhouse` status handler (`tools/registry/greenhouse.ts:239`), and `agronomy.ts:1780`. Add a test pinning regime-aware parity.

## F4 — MEDIUM: Orientation does not expose the mode-scaled energy rate

**Location:** `src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse status` payload; `src/farmbench/engine/observe-views.ts:5762`; `src/farmbench/tools/registry/crop-animal-expansion.ts#get_protected_structure_status` (`:240`).

**Observed:** `manage_greenhouse action=status` returns mode/humidity/fault/disease but no `CLIMATE_ENERGY_CENTS` or weather-scaled bill. `get_protected_structure_status` returns `profiles.greenhouse.energyCentsPerNight = 900`, which no longer applies once the climate seam is enabled (probe: heat bill was 4,800¢; probes/probe-orientation.seed1.out).

**Impact:** The agent cannot forecast the nightly cost, so it cannot make the vent/heat/closed choice economically.

**Fix:** Export a `greenhouseEnergyRateForDay(seed, day, climate, weather)` helper and include `energyRateCentsPerNight` / `expectedNightEnergyCents` in the status and observation payloads. Annotate the structure profile as the flat rate that is bypassed when a climate seam is active.

## F5 — MEDIUM: Sticky-card alert threshold is at the extreme tail of the count distribution

**Location:** `greenhouse-climate.ts#scoutGreenhouse` (`:641-665`), `STICKY_PEST_ALERT_THRESHOLD` (`:39`), `DEGREE_HOUR_PRESSURE_SCALE` (`:37`).

**Observed:** `count = floor(noise · 40 · (0.5 + min(1, degreeHours/600)))`. Since `degreeHours ≤ 30` (setpoint ≤ 40 → `inside − 10 ≤ 30`), pressure ≤ 0.05, so the max count is 21 and the mean is ~10. Count ≥ 20 occurs 0% at 0 dh, 3.29% at 10 dh, 7.95% at 30 dh (`probes/probe-sticky-distribution.seed1.out`).

**Impact:** The high-count alert rarely fires, and the advertised `MAX_STICKY_COUNT` 40 is unreachable. Scouting decisions are rarely driven by the alert.

**Fix:** Normalize the pressure term to the achievable degree-hour range (`pressure01 = min(1, degreeHours / 30)`) and widen the noise span (e.g. `noise · MAX_STICKY_COUNT · (0.25 + 0.75·pressure01)`), or lower `STICKY_PEST_ALERT_THRESHOLD` to ~16 so the alert is a meaningful top-decile signal. Rework the `probe-sticky-distribution` expectations in a unit test.

## F6 — LOW: Short-cash scouting still succeeds with a mislabelled notice

**Location:** `greenhouse-climate.ts#scoutGreenhouse` (`:666-684`) calling `chargeGreenhouseEnergyOrNotice` (`:346`).

**Observed:** With insufficient cash, `chargeGreenhouseEnergyOrNotice` emits a `GREENHOUSE_ENERGY_UNPAID` notice that says "Greenhouse energy ... skipped" and returns `paid:false`; `scoutGreenhouse` still updates `stickyCount` and returns `ok:true` with `costCents:0`.

**Impact:** The notice is wrong for scouting and scouting becomes free under cash pressure.

**Fix:** Either return `{ ok: false, code: 'INSUFFICIENT_FUNDS' }` without updating the count, or add a scouting-specific charge helper/notice code (`GREENHOUSE_SCOUT_UNPAID`) and make the free outcome explicit.

## F7 — LOW: One greenhouse release writes two records with different windows

**Location:** `tools/registry/greenhouse.ts#manage_greenhouse beneficials` (`:176-203`); `greenhouse-climate.ts#releaseGreenhouseBeneficials` (`:687`); `protected-cultivation` unrelated; `beneficials.ts#releaseBeneficials`.

**Observed:** A successful `action=beneficials` calls both `releaseBeneficials` (field-level record with profile persistence 25–35 days) and `releaseGreenhouseBeneficials` (28-day climate record). Settlement reads `field.beneficials`; the greenhouse disease factor reads `beneficialReleaseRecords`.

**Impact:** After day 28 the field record may still suppress pests while the greenhouse record has expired (or vice versa for a 25-day profile). Duplicate/cap checks are split across the two stores.

**Fix:** Keep one store: extend `releaseBeneficials` with the greenhouse persistence (or record the release in `field.beneficials` only) and derive `activeGreenhouseBeneficialReleases` from it. At minimum, align `GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS` with the profile persistence and document the dual record.

## F8 — LOW: Whole-field climate disease penalty ignores covered acreage

**Location:** `src/farmbench/engine/agronomy.ts:1778-1786`; `greenhouse-climate.ts#greenhouseSettlementDiseaseFactor`.

**Observed:** `protectedCoverShare` scales frost buffer and yield multiplier (`protected-cultivation.ts`), but the greenhouse disease multiplier is applied to `fieldPestQuality` for the entire field. On a 40-acre field with a 1-acre greenhouse, 40 acres receive the humidity/disease penalty.

**Impact:** Inconsistent with the documented cover-share invariant and can punish the whole field for a small structure.

**Fix:** Scale the greenhouse factor in `agronomy.ts` by `protectedCoverShare(field)`, e.g. `1 + (factor - 1) * protectedCoverShare(field)`. Do the same in the observation read if it publishes a factor.

## Carry-over note

The prompt’s “remaining high-priority caveat” (night climate energy fails open when cash is short) is still present and is recorded as F2 above. The previous baseline report in this folder found no source-reference issues and did not run a runtime probe; the fixes and findings above supersede it. No source, test, catalog, config or `lat.md` file was modified.


## Implementation status (2026-12-30)

Every finding above was fixed at its root cause and verified with the targeted tests below. No finding remains blocked or partially implemented.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 — Night tick rewinds the clock | High (blocker) | Implemented and verified | `src/farmbench/engine/automation.ts#runNightAutomations` now restores `tickedClock` after `advanceProtectedNight` | `tests/unit/engine/greenhouse-climate.test.ts` → `F1 night pass keeps the advanced clock and bills once` (evening → day 2 morning, exactly one `Greenhouse energy: F-001` posting) |
| F2 — Unpaid Night energy fails open | High | Implemented and verified | `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` falls back to `closed` and recomputes inside temperature/humidity/degree-hours from the fallback; `chargeGreenhouseEnergyOrNotice` note names the fallback | `greenhouse-climate.test.ts` → `F2 unpaid heat night falls back to closed mode`; existing `a short-cash night emits a priced notice and posts nothing` |
| F3 — Weather-source mismatch | Medium | Implemented and verified | `greenhouseDiseaseFactorForDay`, `greenhouseSettlementDiseaseFactor`, `greenhouseEnergyFactorForDay`, `greenhouseEnergyRateForDay` accept a resolved `DailyWeather`; threaded from `advanceGreenhouseNight`, `manage_greenhouse status`, `agronomy.ts`, `transplants.ts`, `observe.ts`, `observe-views.ts` | `greenhouse-climate.test.ts` → `F3 weather override drives disease and energy helpers` |
| F4 — No mode-scaled energy rate in orientation | Medium | Implemented and verified | `greenhouseEnergyRateForDay` exported; `manage_greenhouse status` + observation publish `energyRateCentsPerNight`; observation publishes `fault`; `get_protected_structure_status` publishes `climateSeamEnabled`, `energyRateSource`, `nightlyEnergyCents`, `energyRateNote` | `greenhouse-climate.test.ts` → `F4 status and observation publish the mode-scaled energy rate` |
| F5 — Sticky-card threshold at distribution tail | Medium | Implemented and verified | `greenhouse-climate.ts#STICKY_DEGREE_HOUR_SCALE` (30) and `scoutGreenhouse` pressure term `0.25 + 0.75 * pressure` | `greenhouse-climate.test.ts` → `F5 sticky-card pressure spans the achievable degree-hour range` (0 dh ≤ 10, 30 dh ≥ 20) |
| F6 — Short-cash scout succeeds mislabelled | Low | Implemented and verified | `greenhouse-climate.ts#GREENHOUSE_SCOUT_UNPAID_CODE`; `scoutGreenhouse` returns `INSUFFICIENT_FUNDS` with a scouting notice and leaves `stickyCount` unchanged | `greenhouse-climate.test.ts` → `F6 short-cash scouting fails closed with a scout notice` |
| F7 — Two release records with different windows | Low | Implemented and verified | `releaseGreenhouseBeneficials` accepts `expiresOrdinal`; `manage_greenhouse action=beneficials` mirrors the field record's expiry; the climate cap pre-check was removed so `releaseBeneficials` is the single cap/duplicate authority | `greenhouse-climate.test.ts` → `F7 greenhouse release mirrors the field record expiry` |
| F8 — Whole-field disease penalty ignores cover | Low | Implemented and verified | `agronomy.ts` settlement scales the greenhouse factor by `protectedCoverShare(field)`; observation/status disease factor scaled the same way | `greenhouse-climate.test.ts` → `F8 observation disease factor scales by protected cover share` |

### Intentional behavior change

- F1 also removes the extra `end_phase` previously needed to leave Night on a protected structure without a climate seam (the same clock rewind affected them). Golden reference hashes were not regenerated; any golden comparison will show this clock-step difference by design.

### Docs updated

- `lat.md/crops.md#Greenhouse climate and IPM` — unpaid fallback, weather parity, energy-rate readout, sticky degree-hour scale, scouting refusal, release expiry, cover-share disease scaling.
