# Stage overview

Scope: `prompts/plan-prompt/pest-04-white-mould.md`, single entity `white_mould` on `soybean`.

Overall verdict: **Partially functional** (source-verified only; no runtime probe).

| # | Stage | Status | Evidence | Notes |
|---|---|---|---|---|
| 1 | Identity and profile | Fully functional (source) | source-verified | `PEST_PROFILES.white_mould` matches every published field; stage-gated to `flowering`/`grain_fill` |
| 2 | Pressure and infection model | Partially functional | source-verified | seeded/bounded math is live; infection pressure is sticky (F-05) and not seeded per-field for disease |
| 3 | Advisory separation | Correct | source-verified | advisory helpers correctly classified, named live paths confirmed |
| 4 | Live settlement path | Functional (source) | source-verified | `advancePestPressure` + `cropWeatherStress` + harvest disease branch persist and settle |
| 5 | Economic threshold and treatment | Partially functional | source-verified | threshold and 2,800¢/acre charge live; free scout walk blocks fungicide (F-01); efficacy mismatch (F-04) |
| 6 | Crop loss and quality | Partially functional | source-verified | grade/value loss settles from state; no soybean spray window (F-03); efficacy mismatch (F-04) |
| 7 | Resistance across seasons | Functional (source) | source-verified | `resistanceFactorAfterSpray` live in agronomy + spatial; `projectResistanceTrajectory` advisory only |
| 8 | Beneficial and wildlife interaction | Partially functional | source-verified | live suppression/wildlife paths exist; no beneficial profile targets a disease (F-08) |
| 9 | Observation and alerts | Partially functional | source-verified | `buildObservation` + alerts exposed; threshold alert misnames the pest (F-02); threshold observation gap (F-06); `get_disease_risk` incomplete (F-07) |
| 10 | Failure modes and recovery | Functional (source) | source-verified | specific, non-destructive rejections for all enumerated cases; one duplicate-booking edge (F-11, Low) |
| 11 | Profit, invariants, repeatability | Not runtime-probed | source-verified (structure) | state persists across tick/year; invariants do not bound infection pressure (F-09); economics not probed |

Per-stage details and traces: see `stage-01-*.md` through `stage-11-*.md`.

## Ranked findings summary

| Id | Severity | Headline |
|---|---|---|
| F-01 | High | Free `scout_field` walk records a weed profile on soybean and blocks the `white_mould` fungicide gate |
| F-02 | High | `pestObservationAlerts` uses an all-guilds-equal scalar pressure and alerts `soybean_aphid`, never `white_mould` |
| F-03 | Medium | `CROP_SPRAY_WINDOWS` has no `soybean` entry, so no white-mould window / `protectantWindow` is published |
| F-04 | Medium | Live treated loss uses a hard-coded 0.3 infection multiplier (70% efficacy), not the published 0.55 |
| F-05 | Medium | Persisted `infectionPressure` is never cleared and does not decay |
| F-06 | Medium | No economic-threshold alert is driven from persisted `infectionPressure`; alerts depend on scouting history |
| F-07 | Low | `get_disease_risk` exposes raw pressure + coarse band only (no economic threshold / stage window / spray tool) |
| F-08 | Low | No beneficial profile targets a disease; the "beneficial release" alternative does not exist for white mould |
| F-09 | Low | `assertStateInvariants` does not bound `cropStand.infectionPressure`/`leafWetnessHours` |
| F-10 | Low | Documentation/comment drift on the white-mould window and the disease settlement authority |
| F-11 | Low | `DUPLICATE_SPRAY` only sees completed passes; two concurrent bookings of the same product are allowed |
| F-12 | Low | White-mould degree-day advisory band is never published in `fieldYieldLimiters` |
