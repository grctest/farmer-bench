# 04 — Scouting and release

## Scope

Is sticky-card scouting noisy, does a beneficial release reduce pressure, and does a high count raise an alert?

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` and `lat.md/precision-agronomy.md#Beneficial insects` describe noisy sticky-card counts capped at 40, a 1,000¢ scouting cost, a 20-count pest alert that names a beneficial release when a guild targets the crop, and a beneficial release that suppresses disease pressure (0.15 per active release, capped 0.5) and expires after 28 days.

## What works (source-verified)

- `scoutGreenhouse` (`greenhouse-climate.ts:641-685`) is seeded from `uniform(seed, 'imagery', day, 'sticky:${fieldId}', 0)`, applies the 3-day cadence (`PREREQUISITE`), charges `GREENHOUSE_SCOUT_COST_CENTS` through the shared energy/notice path, and caps `stickyCount` at `MAX_STICKY_COUNT` (40).
- `greenhouseAlerts` (`greenhouse-climate.ts:806-860`) raises `greenhouse:pest:<field>` at `stickyCount >= STICKY_PEST_ALERT_THRESHOLD` (20) and picks `manage_greenhouse action=beneficials` when `fieldHasBeneficialTarget(field)` is true, otherwise `scout`.
- `manage_greenhouse action=beneficials` (`tools/registry/greenhouse.ts:128-206`) validates the field, requires a crop stand, validates the beneficial id, requires a compatible crop guild (`INCOMPATIBLE_BENEFICIAL` before payment), requires the climate seam (`ENABLING_TOOL_REQUIRED`), refuses same-day duplicates (`PRECONDITION_FAILED`/`DUPLICATE_RELEASE`), enforces the 6-record active cap (`RECORD_CAP_EXCEEDED`), then calls `releaseBeneficials` and `releaseGreenhouseBeneficials`.
- `releaseGreenhouseBeneficials` (`greenhouse-climate.ts:687-720`) stores dated release records; `activeGreenhouseBeneficialReleases` expires them after `GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS` (28).
- `greenhouseDiseaseFactor` reduces its multiplier by 0.15 per active greenhouse release, capped at 0.5.

## What is broken or missing for an AI agent

1. **MEDIUM — the alert threshold sits at the extreme tail of the count distribution.** The count formula is `floor(noise · 40 · (0.5 + min(1, degreeHours/600)))`. `degreeHours` is `inside − 10` with `setpointC ≤ 40`, so it is at most 30 and the pressure term is at most 0.05. The authored maximum is therefore 21, the 365-day mean is ~10, and count ≥ 20 occurs on **0%** of days at 0 degree-hours, **3.3%** at 10 degree-hours and **8.0%** at 30. In play the "high sticky-card count" alert is rare and the 40 cap is unreachable. Fix in F5.
2. **LOW — a short-cash scout still returns OK.** `chargeGreenhouseEnergyOrNotice` emits a notice labelled "Greenhouse energy ... skipped" when the 1,000¢ scouting cost cannot be paid, yet `scoutGreenhouse` still updates the count and reports `ok:true`/`costCents:0`. The notice wording is wrong for scouting and the scout is effectively free.
3. **LOW — a greenhouse release creates two records with different windows.** `manage_greenhouse action=beneficials` calls `releaseBeneficials` (writes `field.beneficials`, expires by the profile's 25–35 days) and `releaseGreenhouseBeneficials` (writes the 28-day climate record). Settlement consumes the field record and the disease factor consumes the climate record, so they can disagree after day 28.
4. **LOW (blocker-adjacent)** — no scouting/releasing can accumulate across days in the live dispatcher because the Night clock freezes (F1).

## Runtime probe (seed 1)

`probes/probe-scouting-release.seed1.ts` → `probes/probe-scouting-release.seed1.out` (soybean stand injected so the crop gate is exercised):

- `scout` at 30 degree-hours: `OK`, sticky count 13, cash delta **−1,000¢**.
- Immediate repeat: `PREREQUISITE`.
- Release `lady_beetle`: `OK`, cost **72,000¢** (40 acres × 1,800¢/acre), climate `beneficialReleases: 1`, field `beneficials: 1`.
- Repeat `lady_beetle` same day: `PRECONDITION_FAILED` / `DUPLICATE_RELEASE`.
- `parasitic_wasp` on soybean: `INCOMPATIBLE_BENEFICIAL` (no charge).
- Sticky count forced to 20: status alerts `["greenhouse:pest:F-001"]`, `nextTool: manage_greenhouse action=beneficials`; observation alert carries the same id and a `manage_greenhouse action=beneficials` enabling tool.
- Six active releases + compatible `predatory_mite`: `RECORD_CAP_EXCEEDED`.

`probes/probe-sticky-distribution.seed1.ts` → `probes/probe-sticky-distribution.seed1.out`:

| degreeHours | pressure | max count | mean count | days ≥ 20 / 365 | share |
|---|---|---|---|---|---|
| 0 | 0 | 19 | 9.39 | 0 | 0% |
| 10 | 0.0167 | 20 | 9.72 | 12 | 3.29% |
| 30 | 0.05 | 21 | 10.38 | 29 | 7.95% |

## Verdict for this stage

**Works with a calibration gap.** Scouting is seeded, costed and rate-limited; releases are validated, charged and capped; a high count raises a proper alert with an enabling tool. The alert threshold is statistically hard to reach (F5), and multi-day accumulation is blocked by the Night clock freeze (F1).

