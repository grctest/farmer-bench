# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** FSA payment readout, field status, observation and the payable wall exist, but the deadline facts they publish are contradictory, so an agent cannot tell which deadline is real.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_fsa_payment` | order 37, `finance`, phase `*` | finance entry | none | - | reads applications/funds | base acres, APH, filed acres, spot check, valuation | - | `tools/registry/finance.ts:1701-1805` | source-verified |
| Exposed | `get_field_status` | order 1.5, `*` | observability entry | none | - | field/stand/history | field rows | - | `observability.ts:500` | source-verified |
| Exposed | `get_observation` | order 0, `*` | observe | none | - | - | deadlines, alerts | - | `observe.ts:315` | source-verified |
| Exposed | `get_upcoming_obligations` | finance group | `upcomingObligationItems` | none | - | payables | wall | - | `finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Observable | spot check preview | - | `fsaPaymentReadout` | none | - | - | `acreageSpotCheck` | - | `engine/fsa.ts#fsaPaymentReadout`; `finance.ts:1727` | source-verified |
| Contradictory | election deadline | - | - | - | - | - | day 30 vs signup window | - | `programs.ts:122-185` | source-verified |

## Trace

- `get_fsa_payment` publishes base acres, APH, filed acreage, the spot-check result and the receivable valuation from persisted `programsState` (`finance.ts:1704-1805`).
- `get_field_status` exposes planted stands and bounded field history, which is the same evidence `fsaPlantedAcresForCrop` reads.
- `get_upcoming_obligations` shows insurance/tax/lease payables, so the FSA payment day is one item on a visible wall.
- `fsaElectionDayFor` returns the recorded election day, except that any recorded day inside the signup window is rewritten to `FSA_ENROLMENT_DEADLINE_DAY` (day 30) (`programs.ts:184`), while `file_acreage_report`'s refusal payload prints both `deadlineBasis` and `signupWindow` (`finance.ts:1866-1878`).

## Findings

- **AC-01 (High).** Two published deadline authorities: `FSA_ENROLMENT_DEADLINE_DAY = 30` enforced by `fsaEligibility` (`programs.ts:336-341`) versus the Sep 16-Dec 11 signup window used for elections (`fsaSignupOpen`, `fsaProgramYearIndexFor`). Fix: make `fsaEligibility` accept the signup-window election day or retire the constant from reads.
