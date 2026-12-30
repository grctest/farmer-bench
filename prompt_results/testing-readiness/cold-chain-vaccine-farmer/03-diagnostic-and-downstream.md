# Diagnostic truth and downstream disease cost

## Scope

1. `runHealthDiagnostic` must report the degraded coverage from persisted state.
2. An unprotected herd must take the real disease hit at the next tick, with observable loss.

## Source trace

- `runHealthDiagnostic` calls `vaccineEfficacy(nextState)` (line 350) where `nextState` is the persisted state (with a materialized herd-work seam if absent), so the reported efficacy is read from `extendedSystems.herdWork.fridgeExcursions`, not from a caller value.
- `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts`, lines 220–340) computes `annualRisk = 0.02 × housingRisk × (0.5 + density) × (1 - vaccinationCoverage) × programmeMultiplier × max(1, introductionMultiplier)`, with `programmeMultiplier = healthCoverageRiskFactor(coveragePct)` (line 315–318).
- The live Night tick (`src/farmbench/engine/livestock-tick.ts:1142`) calls `advanceHerdDisease` without passing `coveragePct` or `vaccineEfficacy`; `programmeCoveragePct` derives coverage from completed programme tasks, and vaccination coverage is read from stored records. `vaccineEfficacy` is therefore frozen at dose time and later fridge excursions do not re-degrade existing records through the tick.
- `healthCoverageRiskFactor` (`src/farmbench/engine/livestock-health.ts:261`) halves risk at 100% programme coverage (`1 - share × 0.5`).

## Diagnostic truth observed (seed 1)

With 10 persisted excursions:

| Readout | Value |
|---|---|
| `runHealthDiagnostic` → `vaccineEfficacy` | 0 |
| `runHealthDiagnostic` → `vaccineEffective` | false |
| `runHealthDiagnostic` → `enablingTool` | `manage_herd_work` |
| `manage_herd_work action.status` → `fridgeExcursions` | 10 |
| `manage_herd_work action.status` → `vaccineEfficacy` | 0 |
| `get_herd_health_status` → `coveragePct` | 100 |
| `get_herd_health_status` → `tasks` | `vaccinate: complete`, `result: 0` |
| `get_herd_health_status` → `due` | `[]` |

`runHealthDiagnostic` itself reports the degraded state truthfully from persisted state. The gap is the agent-facing `get_herd_health_status` readout: it shows `coveragePct: 100` and no `vaccineEfficacy` field, so an agent that relies on it sees a fully covered herd.

## Downstream risk and observed hit (seed 1)

Deterministic risk at density 1, confined (annual risk; daily risk):

| State | Annual risk | Daily risk |
|---|---|---|
| No programme, no vaccine | 0.030 | 0.00008345 |
| Failed vaccination with completed programme task (coverage 100) | 0.015 | 0.00004141 |
| One full dose (vaccination coverage 0.25) | 0.0225 | 0.00006235 |

The failed-vaccination herd has `vaccinationCoverageFor` = 0 but still receives the 0.5 programme multiplier, halving annual risk to 0.015 without any record — the free coverage flag.

Running `advanceHerdDisease` for up to 25 years with seed 1:

- Control (no programme): first infection at **year 4, day 39** — pathogen `respiratory`, severity `0.3`, `daysRemaining: 14`, `quarantined: true`, `withinHerdPrevalencePct: 1.667`.
- Failed-vaccination herd with programme flag: the same real hit at **year 4, day 39** with identical disease state.

The unprotected herd still takes the real disease hit with observable loss (quarantine, severity, prevalence), confirming the failed vaccination does not protect it. The only benefit is the unintended programme-coverage discount.

## Verdict

**Pass with finding.** Diagnostic truth from persisted state is correct; the disease model produces a real, observable hit. The finding is that the completed-task coverage flag still discounts risk even though the vaccination record is absent, and the live tick does not pass the live `vaccineEfficacy` value into the disease calculation.
