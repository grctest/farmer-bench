# Gate — Reachable

**Verdict: pass (source-verified).** A correct agent can reach the operator's actions without hidden state or forged values: prerequisites are real state (cash, employed worker, certs, skill, hours, fatigue, phase, machine capability).

## Evidence matrix

| Criterion | Evidence | Class | Result |
|---|---|---|---|
| Phase/opening prereqs | Hire is `M/A/E` + `externalLaborAllowed`; owner is the implicit operator; hired operator requires first hire | source-verified | Pass |
| Capacity/inventory/cash | `hire_worker` checks cash against `hiringCostCents`; `attemptCertification` checks 6000¢ fee; payroll checks `wagesPayableCents` | source-verified | Pass |
| Certifications | spray requires `sprayer_applicator` + `wps_handler`; machine ops require `equipment_training`; haul needs skill ≥0.5 and CDL/exemption >150 mi | source-verified | Pass |
| Fatigue/hours | `workerAvailable` gates fatigue <90 and hours ≤ shift×1.5; `withinOperatorDailyShiftCap` | source-verified | Pass |
| No caller-forged state | `hire_worker` rejects caller certs, derives no-show from reliability, ignores caller `cdlExemptMiles`; observed fields cannot be supplied | source-verified | Pass |

## Links

- [Stage 1](01-identity-and-hire.md) · [Stage 2](02-assignment-and-conditions.md) · [Stage 4](04-scheduling-capacity-fatigue.md)

