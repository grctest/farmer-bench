# Stage 6 — Settled and durable

**Verdict: Partial.** Seed `farmbench-audit-sprayhand-01`, `standard`, 365-day horizon. Evidence: source-verified.

## Evidence matrix

| Requirement | Source symbol | Evidence |
|---|---|---|
| Wages posted once, reconciled with hours/duty | `labor.ts#settleWorkerPay`, `labor-system.ts#createLaborSystem` Night accrual to `wagesPayableCents` (682+), `tools/registry/labor-payroll.ts#laborPayrollToolEntries` single `pay_payroll` cash debit; `workforce.ts#dutyHoursForWorkerOnDay` day-scoped duty hours applied once at Night (`labor-system.ts:667–681`) | source-verified |
| Exam fee and chemistry post once | `workforce.ts#attemptCertification` ledger `professional_fees`/`cash` (1083–1107); `crop-operations.ts#applySprayWorkOrder` once-keyed `crop_protection`/`cash` (955, 1284); `ledger.ts#postLedgerEntry` + `hasLedgerOnceKey` (270) | source-verified |
| Certifications, skill, cooldown survive tick/phase/year | `labour.workers[].certifications`, `.skill`, `state.workerSeams[].certAttempts`, `nextAttemptDay/YearIndex` — persisted, absolute-day cooldown check at `workforce.ts:1060–1079` | source-verified |
| Spray residue, REI, plant-back survive | `extendedSystems.sprayerHygiene`, `field.rei`, `field.plantBackAppliedDay/Year` persisted; `assertSprayerHygieneState` (`state/invariants-extra.ts`), `assertStateInvariants` hub (`state/invariants.ts:155–156`) | source-verified |
| Scoring includes wages, compliance and environment | `scoring.ts#scoreFarmRun` (1291), `#outstandingObligationsCents` (1554–1584) includes `labour.wagesPayableCents`; violated spray filings post fines via `compliance.ts#recordViolation` | source-verified |
| Tick invariant cadence | `tick.ts#runTick` (105–118) always runs `assertSummaryInvariants`, full `assertStateInvariants` by default | source-verified |
| **Spray duty hours/pay settled** | `workforce.ts#advanceSprayStandingDuties` (596–691) records no hours/pay; `dutyHoursForWorkerOnDay` (948) reads only `standingDuties`; `labor-system.ts:667–681` computes duty hours only from that function | source-verified, **gap SPRAY-07b** |

## Complete trace

- Public tool/action + schema: `pay_payroll`, `manage_workforce action=certify|spray_duty|status`, `manage_sprayer`, `file_labour_compliance`.
- Handler: Night labour pass (`labor-system.ts#createLaborSystem`), payroll handler, completion handler `crop-operations.ts#applySprayWorkOrder`.
- Engine mutation: ledger postings, `finance.cashCents` recomputed via `accountBalanceCents`, `wagesPayableCents` accrual/drawdown, worker morale/reliability, field stamps.
- Scheduler/Night caller: `tick.ts#runTick` → `labor` slot → `createLaborSystem` → `runNightDomainPasses` → `advanceStandingDuties`/`advanceDelegationNight`.
- Persisted state / invariants: full hub at Night, cheap summary tier every tick; snapshot/replay preserves worker seams and spray seams.
- Observation: `get_observation` postings, NAV breakdown with wage liability.
- Ledger/NAV: `outstandingObligationsCents` includes unpaid wages; cash, receivables and inventory post once.

## Open finding

- **SPRAY-07b (Medium):** a completed spray standing duty changes reliability/morale and the roster round counter but never books worked hours or pay, so the capacity/payroll consequences of a scheduled spray shift are absent. Care duties do settle their hours via the same Night path — the spray variant is the residual gap.
