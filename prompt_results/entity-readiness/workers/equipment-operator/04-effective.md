# Gate — Effective

**Verdict: partial (source-verified).** Operator actions change real variables (crop/harvest via `workerSkillFactor`, inventory via haul, fatigue, cash/NAV) and depend on persisted truth. One attendance-rate defect (OPE-07) makes no-show materially more frequent than the published probability.

## Evidence matrix

| Criterion | Evidence | Class | Result |
|---|---|---|---|
| Production/quality change | `workerSkillFactor` multiplies harvest settlement and livestock grading; spray applied-rate error from calibration | source-verified | Pass |
| Risk/compliance | injury/illness remove availability; cert/PPE gates block spray; workers comp claims reduce profit | source-verified | Pass |
| Economic variables | wages, 1.5× overtime, payroll penalty, 6% comp premium settle through the ledger | source-verified | Pass |
| Persisted truth over caller labels | no-show derived from seam reliability; qualification from certs/skill/fatigue/hours; observed fields rejected | source-verified | Pass |
| Sale outlets | haul/grader settlement reads persisted worker certs and computed quality, not caller labels | source-verified | Pass |
| **Attendance rate** | scheduler re-rolls no-show each tick (OPE-07) — effective per-day rate ≠ configured probability | source-verified | **Defect** |

## Links

- [Stage 2](02-assignment-and-conditions.md) · [Stage 4](04-scheduling-capacity-fatigue.md) · [Stage 10](10-failure-modes.md) · [OPE-07](findings-and-fixes.md)

