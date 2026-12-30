# Stage overview

Scope: `prompts/plan-prompt/pest-01-corn-rootworm.md`, single entity `corn_rootworm` on `corn` / `corn_early`.

Overall verdict: **Partially functional** (source-verified only; no runtime probe).

| # | Stage | Status | Evidence | Notes |
|---|---|---|---|---|
| 1 | Identity and profile | Fully functional (source) | source-verified | `PEST_PROFILES.corn_rootworm` matches every published field |
| 2 | Pressure and infection model | Partially functional | source-verified | live `advancePestPressure` path; zoneds path drops degree-day share (F-01); insect growth not seed/field hashed (F-05) |
| 3 | Advisory separation | Correct | source-verified | advisory helpers correctly classified; live path is `advancePestPressure` |
| 4 | Live settlement | Partially functional | source-verified | whole-field path persists pestQuality -> yield; zone parity broken (F-01) |
| 5 | Threshold and treatment | Partially functional | source-verified | threshold live, cost from profile; threshold vs realised loss mismatch (F-03) |
| 6 | Crop loss and quality | Partially functional | source-verified | bushels affected via cumulativeQuality; harvest pest value factor keyed on leaf-wetness only (F-02) |
| 7 | Resistance | Functional | source-verified | live in agronomy + spatial + invariants; `projectResistanceTrajectory` advisory only |
| 8 | Beneficial / wildlife interaction | Functional | source-verified | live suppression; scout helper correctly advisory |
| 9 | Observation and alerts | Partially functional | source-verified | alerts/enabling tool exposed; stage window not exposed (F-06); forecast alert effectively dead (F-04) |
| 10 | Failure modes and recovery | Functional (source) | source-verified | specific, non-destructive rejections for all enumerated cases |
| 11 | Profit, invariants, repeatability | Not runtime-probed | source-verified (structure) | state persists across tick/year; economic result not probed |

Per-stage details and traces: see `stage-01-*.md` through `stage-11-*.md`.
