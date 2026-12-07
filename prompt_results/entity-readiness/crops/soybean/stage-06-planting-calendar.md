# Stage 06 - Planting calendar: right, too early, too late

**Stage question.** Is the May 10 - Jun 25 window with May 20 - Jun 5 optimum and the day-166 RMA final planting day actually applied - `PLANTING_SLOPES` giving a late-May optimum with a marked late penalty, `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, the soil-temperature gate and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` all live - with early cold soil meaning crusting/stand kill/replant cost, late planting compressing the 1,200-GDD season, and a replant work order rebinding seed, labour and machine to produce a new stand rather than a notice?

**Path reality.** The whole-field settlement applies the calibrated window, the soil-temperature gate and the final-planting void. The zoned settlement applies the legacy slope and cold gate but not the calibrated tiers or the void factor.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field` publishes `finalPlantingOverride` refusal, late-tier warnings and replant arguments. |
| Reachable | Pass | source-verified | Planting is phase `*`. |
| Executed | Pass | source-verified | Whole-field settlement computes fitness from the calibrated curve and coverage. |
| Effective | Partial | source-verified | Whole-field void factor applies; zoned settlement never applies it. |
| Observable & recoverable | Pass | source-verified | `past_final_planting:...:uninsured` warning, `REPLANT_REQUIRED` with economics, `get_replant_advice`. |
| Settled & durable | Pass | source-verified | Fitness persists on the stand and replant stand replaces the old one. |
| Repeatable & economical | Pass | source-verified | Deterministic date arithmetic; no RNG except the seeded frost stand draw. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Catalog window/optimum | `src/farmbench/catalog/data/crops/soybean.json` `planting` | source-verified | Confirmed |
| Legacy slope: optimum DOY 148, 0.003 early, 0.007 late, 10 C gate | `src/farmbench/engine/timing-curves.ts:51-58` (`PLANTING_SLOPES.soybean`) | source-verified | Confirmed |
| `plantingDateYieldFactor` and `soilTemperatureGate` exist | `timing-curves.ts:173-188`, `:212-224` | source-verified | Confirmed |
| Calibrated window May 20 - Jun 5 (DOY 140-156), -0.4%/day Jun 6-16, -1.2%/day after | `timing-curves.ts:334-368` (`CALIBRATED_PLANTING_WINDOWS.soybean`) | source-verified | Confirmed |
| `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate` | `timing-curves.ts:433-450`, `:453-465` | source-verified | Confirmed |
| RMA final planting day 166 | `src/farmbench/engine/calibrated-finance.ts:161-173` (`RMA_CROP_PROFILES.soybean.finalPlantingDay = 166`) | source-verified | Confirmed |
| `FINAL_PLANTING_DAYS` derives from the RMA profiles | `timing-curves.ts:981-990` | source-verified | Confirmed |
| Post-deadline planting voids coverage at 0.7 | `timing-curves.ts:1019-1032` (`finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR` 0.7) | source-verified | Confirmed |
| The void factor multiplies planting fitness at settlement | `src/farmbench/engine/crop-completion.ts:826-844` | source-verified | Confirmed |
| The agent is warned before planting past the deadline | `src/farmbench/tools/registry-work-order-planting.ts:342-350` | source-verified | Confirmed |
| Cold seedbed warns and blocks only at zero predicted quality | `registry-work-order-planting.ts:1333-1372` | source-verified | Confirmed |
| Zoned settlement uses the legacy slope | `src/farmbench/engine/crop-zones.ts:474-480` | source-verified | Divergence from the calibrated authority |
| Zoned settlement never applies final-planting coverage | `src/farmbench/engine/crop-zone-commit.ts:280-430` (plant commit has no coverage term); `registry-work-order-planting.ts:1728-1739` refuses the caller override but only warns through `planPlantFanout` | source-verified | Divergence |
| Replant triggers exist (65,000 vs 135,000 target before DOY 161) | `timing-curves.ts:522-532`, `:597-614` | source-verified | Confirmed |
| Replant feasibility / economics | `timing-curves.ts:835-880` (`replantFeasible`, `replantFeasibleForDay`, `replantEconomics`) | source-verified | Confirmed |
| `plant_field` demands `replant:true` on a failed stand and returns economics | `registry-work-order-planting.ts:757-796` | source-verified | Confirmed |
| Scheduler creates a follow-up replant work order | `src/farmbench/tools/registry/scheduler.ts:959-984` | source-verified | Created, but it cannot settle (SBA-15) |
| Insurance prevented-planting reads the same RMA calendar | `src/farmbench/engine/insurance-engine.ts:203-230`, `src/farmbench/tools/registry/insurance.ts:234-242`, `:612` | source-verified | Confirmed |

## End-to-end trace

- **Public tools:** `plant_field` (`field-work.ts:273`), `get_replant_advice` (`observability.ts:2682`), `get_crop_guide`, insurance tools.
- **Schema / registration / availability:** single registry; `get_replant_advice` phase `*`.
- **Handler:** `createPlantingWorkOrder` converts the clock to a Jan day (`janDayOfYearFromRunDay`), builds warnings and effect data.
- **Engine mutation:** at completion `applyPlantCompletion` computes fitness (calibrated factor x herbicide x unharvested carryover) and multiplies the late-insurance void factor (`crop-completion.ts:826-844`).
- **Scheduler / Night:** a failed stand can trigger a replant follow-up order (`registry/scheduler.ts:934-983`); the scheduler binds machine/operator/seed.
- **Observation:** `get_replant_advice` returns crusting loss, population versus trigger, feasibility and recommendation (`observability.ts:2682-2755`).
- **Ledger / NAV:** replant consumes a second seed expense and machine pass; insurance coverage is a policy state.
- **Invariants:** stand planting day/year and fitness are validated (`state/invariants.ts` around the stand checks).

## Source-verified specifics

- `calibratedPlantingYieldFactor('soybean', day)` is exactly 1 through DOY 156, 0.996 at 157, 0.948 at 167 and 0.768 at 182, as asserted by `tests/unit/entity-readiness/crops-soybean.test.ts` (SB-02).
- The catalog window (ends Jun 25 = DOY 176) extends 10 days past the RMA final day (166), so an agent can legally plant in the catalog window and be `void_uninsured`; the planting tool warns with `past_final_planting`.
- A caller cannot override coverage: `finalPlantingOverride` is rejected as `VALIDATION_ERROR` on both whole-field (`:1238-1249`) and zoned (`:1728-1739`) paths.

## Gaps

- **High (SBA-01):** the default zoned path prices planting from the legacy slope and never applies the 0.7 void factor.
- **Medium (SBA-15):** the scheduler-generated replant order carries `seedUnits: 0` with `populationFactor: 1` (`src/farmbench/tools/registry/scheduler.ts:959-984`), which planting settlement rejects (`crop-completion.ts:788-799`); it does not rebind seed and cannot produce a new stand.
- **Low:** the catalog window and the RMA deadline disagree by 10 days (design, but the agent must read the warning to know).
