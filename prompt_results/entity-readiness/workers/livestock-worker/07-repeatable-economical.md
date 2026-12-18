# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability reported separately.

## Evidence matrix

| Repeatability / economics claim | Current-source result | Evidence class |
|---|---|---|
| Standing duties repeat across cycles | `advanceStandingDuties` advances `lastDoneYearIndex/lastDoneDay` by absolute day and rotates assignees from that duty's own completion count (`workforce.ts:693-852`); roster and completions survive snapshot round-trip (`invariants-standing-reload.ts#assertStandingReloadRoundTrip`) | source-verified |
| Bedding age and specialties persist | `HerdState.care.lastBeddingDay` and `workerSeams[].specialty` are persisted seams, validated by `assertLivestock`/`assertStandingDutiesState` (`invariants-livestock.ts`, `invariants-extra.ts:1792-1799`) | source-verified |
| Performance persists across days/years | `workerSeams[].performanceScore`, `coachingCount`, `warningCount`, `certAttempts`, `nextAttemptDay` are seam fields; `advanceWorkerPerformanceNight` folds finished tasks once (`worker-performance.ts`, `labor-system.ts:530`) | source-verified |
| Guard paths fail safely | No cash/state mutation on wage-out-of-band, unknown worker/specialty, skill floor, specialty requirement, exhausted/injured hand, unknown herd/cert, insufficient cash, record caps; each returns a stable code + unchanged state (`labor.ts`, `workforce.ts`, `task-assignments.ts`, `delegation.ts`) | source-verified |
| Night guards fail closed | `advanceDelegationNight` fails unreviewed critical work (`delegation.ts:605-618`); `settleWorkerPay` withholds pay with a `verify_task` notice (`labor.ts:399-441`); `workerAvailable` gates injured/ill/exhausted hands (`labor.ts:499-510`) | source-verified |
| 365-day horizon / phase clock / terminal | `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, 1,460 ticks; `advancePhase` rolls day 365 into the next year; scoring exposes `FarmOutcome`/`isBankrupt` and `terminalSettlementPayout` (`core/calendar.ts`, `engine/clock.ts`, `scoring.ts`) | source-verified |
| Fixed-seed production reachability | Not re-probed. No dispatcher run, no `bun test`, no full check chain. Source alone proves the paths and the guards; it cannot prove a seeded dispatcher path succeeds. | not re-probed |
| Economic viability of the livestock worker | Not verifiable from source alone. Costs and rates are source-derived (livestock band 1600–2800¢/h, 1.25 night premium, 1.5 overtime, `payrollPenaltyCents`, `workersCompPremiumCents`, 0–15,000c care-task costs), but the realised herd-health/welfare value depends on the persisted season path and no authorized fixed-seed run was performed. The scripted reference and one seed are explicitly not evidence of entity profitability. | not verifiable |

## Complete trace

**Second-cycle technical path:** hire (band-checked) → specialty at 0.5 → roster 11 duties → Night `advanceStandingDuties` (attendance, pay deduction, care stamp) → night pay settlement → `pay_payroll` → next-day capacity sees `dutyHoursReservedForState` and `dutyHoursForWorkerOnDay` → bedding age from `careStatus` feeds the nightly `healthPct` debit → observation discloses duty status and bedding age → repeat. Every seam is persisted and invariant-checked; no caller label is trusted for wage, specialty, care stamp or price.

**Guard-path technical path:** out-of-band wage → `WAGE_OUT_OF_BAND` with unchanged state; sub-0.5 specialty → `SKILL_TOO_LOW`; unqualified health duty → `SPECIALTY_REQUIRED` + `manage_workforce`; under-0.8 unescorted night chore → `NEEDS_SUPERVISION`; exhausted/injured hand → `OPERATOR_EXHAUSTED`/`DUTY_UNAVAILABLE`; failed critical review → withheld pay + `verify_task`. None mints cash or crashes.

## Assessment

- **Technical repeatability: Pass.** The second-cycle path, persistence and guard failures are all source-verified.
- **Economic viability: Not verifiable.** No runtime probe was authorized or run; LW-01 also means the Night duty path understates care expense, so any economics derived from that path would be biased even with a probe.

**Gate result: Not verifiable (runtime) / Pass (technical repeatability).**
