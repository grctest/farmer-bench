# Potato late blight (`potato_late_blight`) — verification

## Fixed evidence setup
- Seed: `42`; Ruleset: current; Opening scenario: "standard diversified farm"; Horizon: 365 days.
- **Runtime behaviour: not re-probed.** No `bun test`, full check chain, live provider, `lat` CLI, or dispatcher probe.

## What was verified (source-verified)
- `PEST_PROFILES.potato_late_blight` values, host, stage gate (`pests.ts:422-436`).
- First-match determinism / provisional exclusion (`pests.ts:437-472`, `:537-560`).
- Pressure math (`pests.ts:749-902`) and weather caller (`crop-zones.ts:1617-1658`).
- Parallel settlement model `potatoBlightPressure` and `potatoBlightQuality` (`crop-quality.ts:63-109`).
- Night persistence of `cropQuality.blightPressure` (`agronomy.ts:1485-1514`).
- Potato harvest branch, protectant window and timing adjustment (`crop-completion-harvest.ts:921-1003`, `crop-completion.ts:1316-1358`, `crop-quality.ts:1996-2030`).
- Curing/grade (`crop-quality.ts:913-934`).
- Spray gates and rejection codes.
- Resistance and beneficial/wildlife live paths.
- Window alert and its pressure source (`observe-alerts.ts:1287-1299`).

## What could not be verified
- 365-day economics (grade/yield saved vs 4,200¢/acre and resistance carryover) — requires a dispatcher run, not authorised.
- Second-season persistence end-to-end.
- Whether spray cash posts at creation or execution (only beneficial/winterisation funds checks confirmed).
- Full downstream buyer enforcement (lot truth confirmed; every outlet not traced).

## Queries / commands used
- `grep` across `src` for the named helpers and `blightPressure`, `diseaseGrade`, `potatoBlightPressure`, `potatoBlightProtectantWindow`, `potatoBlightTimingAdjustment`, `potatoCureOutcome`, `settledPestProfileId`.
- Direct `read` of the cited ranges.
- `rg` unavailable (`rg: command not found`); grep tool used instead.

## Evidence-class summary
- source-verified: all findings PB-1..PB-5.
- committed-artifact: `lat.md/precision-agronomy.md` intent statements.
- runtime-probed: none.
- historical: prior V-03/V-04/V-05 IDs; not relied on.

## Overall verdict
**Partially functional.** Technical support partial; economic viability **not verifiable** from source.

## Enhancement pass

Re-verified against current source (no runtime re-probe): profile row and stage
gate (`pests.ts:422-436`), first-match/provisional exclusion
(`pests.ts:437-472`, `:537-560`), the parallel settlement model
(`crop-quality.ts:63-109`, `agronomy.ts:1485-1514`), protectant window and
timing (`crop-completion.ts:1316-1358`, `crop-quality.ts:1996-2030`), pest
economics (`crop-completion-harvest.ts:1245-1253`, `:1280-1289`, `:1468`), the
constant-value live alert (`observe-views.ts:3428`, `pests.ts:593`), scouting
provisional selection (`field-work-advisory.ts:97-113`) and the `cropQuality`
replacement at `agronomy.ts:1511-1514`.

Not re-verified: 365-day economics, second-season persistence and any
dispatcher outcome; no probe was authorised.

Queries/reads used: grep `potato_late_blight`, `blightPressure`,
`potatoBlightPressure|potatoBlightTimingAdjustment|potatoBlightProtectantWindow`,
`settledPestProfileId`, `CROP_SPRAY_WINDOWS`, `pestObservationAlerts`,
`fieldCropQuality`; direct reads of the cited ranges.

Evidence-class summary: source-verified for all enhancement dispositions; 0
committed-artifact, 0 runtime-probed, 0 historical.
