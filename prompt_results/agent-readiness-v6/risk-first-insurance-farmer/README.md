# Risk-first / insurance farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/16-risk-first-insurance-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` |
| Detail | `individual` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Evidence | source-only; runtime **not re-probed** |

## Verdicts

**Overall: Partially functional.**

- **Technical support: broad in source, runtime not re-probed.** Insurance
  enrollment, acreage filing, Night premium billing and year-end indemnity,
  non-crop policies with lapse context, disaster aid, incidents with paid
  playbooks, upkeep deferral debt, payroll and solvency machinery all have
  live owners. Three gaps remain around deadlines and claim evidence.
- **Economic result: not established.** No fixed-seed 365-day run was
  executed; surviving a shock-driven season is unproven.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-coverage.md](stage-2-coverage.md) | 2 Coverage |
| [stage-3-prevention-obligations.md](stage-3-prevention-obligations.md) | 3 Prevention and obligations |
| [stage-4-incident-response.md](stage-4-incident-response.md) | 4 Incident response |
| [stage-5-claims-aid.md](stage-5-claims-aid.md) | 5 Claims and aid |
| [stage-6-settlement-solvency.md](stage-6-settlement-solvency.md) | 6 Settlement and solvency |
| [stage-7-outcome-repeatability.md](stage-7-outcome-repeatability.md) | 7 Outcome and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **INS-01 (High)** - the coverage-voiding `insurance_sales_closing`
  compliance filing is due day 15, but `enroll_insurance` accepts enrollment
  until day 74 and does not record the filing. An enrollment after day 15 is
  billed but its indemnity is void at year-end settlement, and a late filing
  cannot cure it.
- **INS-02 (Medium)** - `report_crop_loss` measures the 72-hour notice window
  from a caller-supplied `lossDay`; no persisted event, harvest or incident
  anchors it.
- **INS-03 (Medium)** - the appeal deadline is `lossDay + 60` and the denial
  lookup is scoped to the current year, so a day-365 denial is effectively
  unappealable once the year turns (and a late denial can be born late).
- **F16-02 (Low, preserved)** - incident alerts do not expose the loss count
  or the next loss deadline after escalation; the status tool does.
