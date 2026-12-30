# Gate 06 — Settled and durable

Pass criteria: cash, receivables, inventory and NAV post once; invariants and snapshots survive
the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

| Settlement | Authority | Once-only / invariant | Evidence |
|---|---|---|---|
| Wages | `settleWorkerPay` at Night → `wagesPayableCents`; `pay_payroll` → `labor`/`cash` ledger | balance decrement prevents double pay; second call `VALIDATION_ERROR` | source-verified |
| Comp premium | `pay_payroll` adds `insurance`/`cash` line | priced from current accrual | source-verified |
| Comp claims | Night injury hook → `insurance`/`cash` | per-injury push | source-verified |
| Payroll fine | `payrollPenaltyCents` quoted at Night (finance posts) | high-water `payrollPenaltyAssessedCents` | source-verified |
| Hire cost | `labor`/`cash` $50 one entry | — | source-verified |
| Care supply cost | manual path `payCost`; **the Night roster path skips it** | — | source-verified (LW-01) |
| Bedding / health / care state | persisted `herd.care`; survives year boundary via absolute ordinals | — | source-verified |
| Roster / completions | persisted `extendedSystems.standingDuties`; validated by `assertStandingDutiesState` | 16 duties / 64 completions caps | source-verified |
| Scoring | `scoreFarmRun` consumes cash, ledger, inventory and livestock NAV | — | source-verified |
| Invariants | `assertStateInvariants` after every tick (`runTick`) and `assertSummaryInvariants` daily | — | source-verified |

- `runDutyRound` pays the supply cost before `recordCareTask`, but `recordCareTask`'s per-tick
  guard means a retry charges cost with no effect (LW-03).
- Year boundary: duty overdue, care ages and cert cooldowns all use `yearIndex*365 + day`
  ordinals, so the boundary rolls forward cleanly (`source-verified`).

Verdict: **partial** — wages and care state settle once and persist; the night duty supply cost
is never posted (LW-01).
