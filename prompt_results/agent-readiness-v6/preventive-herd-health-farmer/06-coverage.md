# Stage 6 - Coverage

Persona asks whether programme coverage changes real risk or only a display. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Farm-wide coverage | `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` (`488-499`) | 0-100, 100 when no tasks |
| Per-herd coverage | `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` (`167-180`) | null when no tasks |
| Coverage risk | `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` (`248-252`) | `1 - share*0.5` |
| Disease introduction | `livestock-disease.ts#advanceHerdDisease` (`188-340`) | coverage + vaccination multipliers |
| Night caller | `src/farmbench/engine/livestock-tick.ts:1107-1137` | passes neither `coveragePct` nor `vaccineEfficacy` |
| Quarantine/sale | `livestock-sale-gate.ts#livestockSaleGate` (`476-...`) | reads actual disease/quarantine/withdrawal |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | both coverage figures exported and published | pass | `healthProgrammeCoverage`, `programmeCoveragePct` | source-verified |
| Live disease caller | `advanceHerdDisease` called at Night per herd | pass | `livestock-tick.ts:1107-1109` | source-verified |
| Coverage input | per-herd `programmeCoveragePct` used when no farm-wide value is supplied | pass | `livestock-disease.ts:279-281` | source-verified |
| Coverage input | farm-wide `healthProgrammeCoverage` reaches the disease roll | **no** - the tick never passes `coveragePct`; the field's doc comment says it is fed from the farm-wide figure | `livestock-disease.ts:201-202`, `livestock-tick.ts:1108-1136` | source-verified |
| Vaccination | coverage reduces introduction and within-herd incidence | pass | `221-234,270-290` | source-verified |
| Coverage effect | coverage lowers introduction risk by at most half | pass | `healthCoverageRiskFactor` (`1 - share*0.5`) | source-verified |
| Quarantine | disease/quarantine blocks sale | pass | `livestockSaleGate` (`536-576`) | source-verified |
| Sale eligibility | coverage itself is treated as sale permission | no - the gate reads disease state, not coverage | `livestockSaleGate`, `checkLivestockSaleAllowed` | source-verified |
| Observable | coverage shown to the agent | pass, but `get_herd_health_status.coveragePct` is the farm-wide value (PHH-18) | `herd-health.ts:160` | source-verified |

## Trace

1. **Farm-wide.** `healthProgrammeCoverage` counts every programme task on the farm and the share that is complete and not due (`taskIsDue` with `HEALTH_TASKS` intervals).
2. **Per-herd.** `programmeCoveragePct` counts one herd's tasks using a local `DEFAULT_TASK_INTERVAL_DAYS` copy (same values today).
3. **Disease introduction.** For an uninfected herd, `annualRisk = 0.02 * housingRisk * (0.5 + density) * (1 - vaccinationCoverage) * programmeMultiplier * introMultiplier`, capped by `max(1, intro)`, converted to a daily risk and drawn on the `disease` coordinate.
4. **Within-herd.** For an infected herd, the incidence draw is reduced by vaccination coverage and by quarantine/treatment factors.
5. **Sale.** The sale gate blocks on active quarantine, standstill, withdrawal and clinical sickness; it never reads coverage, so coverage cannot be mistaken for sale permission.
6. **Display.** `get_herd_health_status` returns the farm-wide coverage for a single herd's report; the per-herd number is only used inside the disease roll.

## Notes

- The two coverage numbers agree only when the farm has one herd; otherwise the reported number can differ from the one that prices that herd's infection risk.
- Coverage is a risk multiplier, not an eligibility gate - a herd with 100% programme coverage but an active disease is still blocked from sale, and a herd with 0% coverage and no disease can sell.
