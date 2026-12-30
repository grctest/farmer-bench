# Gate 04 — Effective

Pass criteria: the intended production, quality, risk, compliance or economic variable changes;
dependent reads and settlement consume persisted truth rather than caller labels; every sale
outlet enforces the same gates.

| Effect | Persisted truth | Evidence |
|---|---|---|
| Feed/water/bedding/clean | `herd.care` timestamps, `healthPct` delta, `feedReserveKg`/`waterReserveL` credits | source-verified |
| Bedding > 7 days | `beddingStalenessPenaltyPerDay` 0.25/day on the Night tick; dairy `mastitisRiskFromBedding` | source-verified |
| Health chores | `recordCareTask` health delta, `lastVet`/`lastInspection` stamps, `recordStateDiagnostics` | source-verified |
| Vaccination | `vaccinateHerd(pathogen)` in the manual path; herd-health `CERT_REQUIRED` | source-verified |
| Disposal | `dispose` removes head/value and records the disposal duty | source-verified |
| Night chore | `nightWorkExposure`, `nightWorkRecoveryDays`, `nightExposureCount`; next-Night fatigue debit/recovery | source-verified |
| Attendance | `DutyCompletionRecord.status` drives pay deduction, morale, reliability and `dutyStatus` | source-verified |
| Wages | `updateWorkerDay` + `dailyLaborCycle` → `payAccruedCents` → `settleWorkerPay` → `wagesPayableCents` | source-verified |
| Injury | `rollInjury` + comp claim; `workerAvailable` blocks | source-verified |
| Performance | `advanceWorkerPerformanceNight` → `performanceScore` → `workerSkillFactor`/`taskReviewScore` | source-verified |
| Gate parity | `husbandry_task` enforces skill/specialty/cash/crew-hours; the roster Night path enforces skill/specialty/availability only (no cost, no cert/PPE) | source-verified (LW-01/02) |
| Feed credit | partial ration lot passes the entry gate but `creditCareReserves` silently returns unchanged (LW-06) | source-verified |

Verdict: **pass with caveats** — variables change and persist, but the night roster path and
the feed-credit path break gate parity (LW-01, LW-02, LW-06).
