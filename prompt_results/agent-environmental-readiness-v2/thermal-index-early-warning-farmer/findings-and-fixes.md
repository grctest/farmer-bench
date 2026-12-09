# Findings and fixes — thermal-index early-warning farmer

Severity-ranked with exact file/symbol fixes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 4 |

## Medium

### M1 — Danger booleans carry no enabling tool and delivery is observation-only

- **Where:** `src/farmbench/engine/observe-views.ts` thermal block (`heatDanger`, `coldDanger`); `HerdObservation` in `src/farmbench/engine/observe.ts`; advisory tool group in `src/farmbench/tools/registry/foundation.ts`.
- **Problem:** The agent is told it is dangerous but not what to do; there is no alert object, no `enablingTool`, no countdown, and no advisory tool exposing the index. Delivery is observation-only.
- **Fix:** Replace the bare booleans with a structured warning: `{ code: 'HEAT_DANGER' | 'COLD_DANGER', severity, value, threshold, enablingTool: 'manage_livestock action:shelter' | 'action:water', daysAhead }`. Add it to `predationAlerts`-style alerts and expose a `manage_livestock action: 'thermal_status'` read so tool-only agents see it. Add a forecast-crossing flag using `forecastWeather` for tomorrow.
- **Re-verified / corrected:** the "no alert object" claim is too broad. Cold danger already emits a Night notice `COLD_STRESS_DANGER` with shelter advice (`livestock-tick.ts:303-315`), and species-specific heat-window alerts already exist (`observe-alerts.ts:1575-1630` for layers/feedlot, `:2706-2760` for broilers). What remains true: the THI/wind-chill danger booleans themselves carry no `enablingTool`, countdown or forecast crossing, and the two readouts disagree on field names - observation publishes `thermalThreshold` (`observe-views.ts:2570`) while the livestock tool publishes `heatThreshold` (`tools/registry/foundation.ts:558`). Medium retained; the fix is valid and the field-name drift should be fixed in the same change.

### M2 — Two heat-danger definitions; `stressIsDangerous(...,'heat')` is dead and disagrees

- **Where:** `src/farmbench/engine/livestock-depth.ts#stressIsDangerous` (fixed `HEAT_DANGER_THI = 80`) vs `#heatStressDanger` (humidity-derived threshold). No runtime caller passes `'heat'`.
- **Problem:** Public docs/constants advertise THI 80, but the live path uses a different, humidity-dependent threshold. An agent reasoning from `HEAT_DANGER_THI` will be wrong near the boundary, and the dead branch is misleading.
- **Fix:** Make `stressIsDangerous(index, 'heat')` delegate to the humidity-aware criterion (or delete the heat branch and document `heatStressDanger` as the single authority). Remove or re-document `HEAT_DANGER_THI`, and add a test that both agree at 50% and 90% RH.
- **Re-verified:** still two definitions - fixed `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255`, branch at `:303`) vs humidity-derived `heatStressDanger` (`:280-282`). Runtime callers use only the cold branch (`livestock-tick.ts:245`, `observe-views.ts:2569`, `tools/registry/foundation.ts:557`); the heat branch is called only by `tests/unit/engine/w6-livestock-environment.test.ts:45-46` (source-verified). A third copy, `HEAT_BANDS.heatDangerThi = 80` (`livestock-ration.ts:852`), is dead - see NEW-01. At 50% RH the humidity-derived threshold is 81, so the two disagree at THI 80. Confirmed.

## Low

### L1 (corrected) — Cold-danger penalty capped small; it is not Night-only

- **Where:** `src/farmbench/engine/livestock-tick.ts` (wind-chill block, `Math.min(0.01, ...)`).
- **Problem:** Daytime wind-chill is ignored and the worst-case mortality addition is 1%, so the danger flag over-promises.
- **Correction:** the "Daytime wind-chill is ignored" premise is wrong. `thermalReserveForHerd` runs on every livestock tick - the system has no phase gate (`livestock.ts:406` only computes a `night` flag; bedding demand is divided by 4 at `:421`, i.e. four ticks per day) - and the wind-chill penalty at `livestock-tick.ts:244-252` is unconditional. Only the `COLD_STRESS_DANGER` notice is Night-gated (`:303-315`). The per-tick mortality cap is `Math.min(0.01, addedPenalty * 0.0005)` (`:251`), applied on each tick, so the worst-case daily total is up to ~0.04 by source arithmetic.
- **Fix:** keep the cap finding; scale the addition with the wind-chill gap (or publish the per-tick and per-day caps), and decide explicitly whether four applications per day is intended.

### L2 — Wind-chill pairs daily tMin with daily mean wind

- **Where:** `src/farmbench/engine/livestock-tick.ts` (`coldStressIndex(tMinC, runWx.windMs ?? 0)`).
- **Problem:** Mixing the minimum temperature with a mean wind can misstate the coldest wind-chilled moment.
- **Fix:** Use a cold-hour wind estimate (or the minimum of hourly wind) when available; otherwise document the approximation.
- **Re-verified:** `coldStressIndex(tMinC, runWx.windMs ?? 0)` is still the call (`livestock-tick.ts:244`) (source-verified). Confirmed.

### L3 — No farm-level thermal aggregation

- **Where:** herd observation only.
- **Problem:** An agent must poll every herd.
- **Fix:** Add a farm-level `thermalRisks: [{ herdId, kind, severity }]` summary to the observation or a status tool.
- **Re-verified:** the thermal block is still per-herd (`observe-views.ts:2551-2574`; tool mirror `tools/registry/foundation.ts:540-564`), with no farm-level aggregate (source-verified). Confirmed.

---

## New findings (enhancement pass)

### NEW-01 (Low) — `HEAT_BANDS.heatDangerThi` is a dead third copy of the heat-danger threshold

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/livestock-ration.ts:852` (`heatDangerThi: 80` inside
  `HEAT_BANDS`, `:844-853`).
- Why: nothing reads `heatDangerThi` (one definition, zero consumers), while the live criterion is
  the humidity-derived `heatStressThresholdForHumidity` (`livestock-depth.ts:275-282`) and a
  second copy `HEAT_DANGER_THI = 80` sits in `livestock-depth.ts:255`. Three numbers for one
  concept, two of them dead or wrong near the boundary, so an agent or developer reading
  `HEAT_BANDS` gets a misleading authority.
- Fix: delete `heatDangerThi` from `HEAT_BANDS`, and either delete `HEAT_DANGER_THI` or make it a
  documented alias of the humidity-aware path (see M2).
- Positive regression: no reference to `heatDangerThi` remains; a grep for `80` as a heat
  threshold finds one owner.
- Negative regression: `HEAT_BANDS` intake/health/mortality behaviour is unchanged.

---

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| M1 | Corrected | Cold danger has a Night notice and heat windows have alerts; the bare THI booleans still lack an enabling tool, and `thermalThreshold` vs `heatThreshold` drift. Medium kept. |
| M2 | Confirmed | Heat branch dead at runtime (test-only), fixed 80 vs humidity-derived 81 at 50% RH; a third dead copy exists in `HEAT_BANDS`. |
| L1 | Corrected | Penalty runs every livestock tick (4/day), not Night-only; only the notice is Night-gated; per-tick cap 0.01 confirmed. |
| L2 | Confirmed | `livestock-tick.ts:244`. |
| L3 | Confirmed | Per-herd only (`observe-views.ts:2551-2574`). |
| NEW-01 | New (Low) | Dead duplicate `heatDangerThi` (`livestock-ration.ts:852`). |

Counts: 3 confirmed / 2 corrected / 0 invalidated / 1 new. No runtime was re-probed (seed 42,
current ruleset, "standard diversified farm", 365 days).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| M1 | Medium | OPEN | The THI/wind-chill booleans still carry no `enablingTool`, countdown or forecast crossing, and the field-name drift remains: `thermalThreshold` (`observe-views.ts:2570`) vs `heatThreshold` (`foundation.ts:587`). The cold notice (`livestock-tick.ts:303-315`) and heat-window alerts do not close this. No register fix. |
| M2 | Medium | OPEN | Two heat-danger definitions remain: fixed `HEAT_DANGER_THI = 80` (`livestock-depth.ts:255`, branch `:303`) vs humidity-derived `heatStressDanger` (`:280-282`); runtime callers use only the cold branch (`livestock-tick.ts:245`, `observe-views.ts:2569`, `foundation.ts:586`) and the heat branch is test-only. No register fix. |
| L1 | Low | OPEN | The per-tick mortality cap is still `Math.min(0.01, addedPenalty * 0.0005)` (`livestock-tick.ts:251`) and runs on every livestock tick (no phase gate; bedding is divided by 4 at `livestock.ts:421`); only the notice is Night-gated (`:303-315`). Whether four applications per day is intended remains a product decision. |
| L2 | Low | OPEN | `coldStressIndex(tMinC, runWx.windMs ?? 0)` still pairs the daily minimum with mean wind (`livestock-tick.ts:244`); no cold-hour wind estimate and no documented approximation. |
| L3 | Low | OPEN | The thermal block is still per-herd (`observe-views.ts:2551-2574`; tool mirror `foundation.ts:569-593`) with no farm-level aggregate (`thermalRisks` has no source match). |
| NEW-01 | Low | OPEN | `HEAT_BANDS.heatDangerThi = 80` (`livestock-ration.ts:852`) still has zero readers; it is the third copy in the same threshold family as M2. |

Counts: 6 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 0 deferred, 6 open, 0 needs-runtime.
<!-- closure-pass:end -->
