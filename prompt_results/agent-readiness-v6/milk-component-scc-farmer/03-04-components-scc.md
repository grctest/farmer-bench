# Stages 3-4 - Components and SCC

Fixed setup: seed 42, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; claims **source-verified** unless labelled otherwise.

## Stage 3 - Components

`deriveMilkComponents` (`src/farmbench/engine/dairy-operations.ts:1190-1223`) derives fat/protein from lactation stage, mastitis cases and an SCC drag, clamped to published ranges. `milkSettlementMultiplier` (`:1232-1277`) converts the calibrated Class III base (`CALIBRATED_DAIRY.classIiiBaseCentsPerCwt`, `:1226-1229`) and protein/butterfat adjustments into a bounded component multiplier and an SCC discount from the single `sccPriceAdjustmentCentsPerCwt` table. `milkComponentPricing` (`:1430-1469`) adds only a clamped, persisted-worker skill factor, and `milkSettlementValueCents` (`:1294-1302`) applies the multiplier once to the collected value. Settlement at sale aggregates every settled lot by quantity for components and takes the worst SCC (`aggregateMilkLotQuality`, `:1321-1350`), and blends consumed lots' multipliers (`blendMilkSettlementMultiplier`, `:1360-1385`) so a clean small lot cannot reprice a discounted one.

| Anchor | Owner symbol | Evidence | Result |
| --- | --- | --- | --- |
| Components | `deriveMilkComponents` | source-verified | Stage/mastitis/SCC, bounded |
| Class III base | `MILK_CLASS_III_BASE_CENTS_PER_CWT` | source-verified | Calibrated midpoint |
| Pricing | `milkComponentPricing` | source-verified | One multiplier, clamped skill |
| Settlement | `milkSettlementValueCents` | source-verified | Applied once |
| Shipment quality | `aggregateMilkLotQuality` | source-verified | Quantity-weighted, worst SCC |

## Stage 4 - SCC

`schedule_health_programme kind=scc` schedules the task and `run_herd_diagnostic kind=scc` runs it (`src/farmbench/tools/registry/herd-health.ts:20-133`). Operator skill is read from the bound worker through `routineOperatorSkill`; a caller `operatorSkill` is echoed as ignored (`:91-93`). `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:211-413`) draws a seeded noisy result, computes `measuredScc = 80 + result*420`, flags mastitis above the calibrated threshold, records a mastitis treatment with a milk-discard withdrawal, and writes herd `scc`/`mastitis`. The sale gate then reads that persisted SCC, so the diagnostic has a real effect on price and rejection.

| Anchor | Owner symbol | Evidence | Result |
| --- | --- | --- | --- |
| Schedule | `schedule_health_programme` | source-verified | Free scheduling, due-aware |
| Run | `run_herd_diagnostic` | source-verified | Seeded result, fee posted |
| Skill | `routineOperatorSkill` | source-verified | Caller value ignored |
| Result effect | herd `scc`/`mastitis` + treatment | source-verified | Mutates quality state |

Residual: a non-mastitis draw overwrites the persisted SCC with the measured value even when it is lower than before, so a lucky test can improve the sale gate without any treatment (MCS-01). The 400 limit is duplicated as a literal at both gates instead of `MILK_SCC_THRESHOLDS.limit` (MCS-02).
