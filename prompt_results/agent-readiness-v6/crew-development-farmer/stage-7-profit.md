# Stage 7 - Profit

Goal: reconcile hiring, training, certification, wages, review withholding, incidents and work quality against output and terminal NAV; repeat assignment-review-payroll cycles and cross a year boundary. Technical support and economic viability are reported separately.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Hire | `hire_worker` handler -> ledger | hiring fee plus wage accrual | source-verified |
| Training | `labor-training.ts:120-136` | professional_fees debit / cash credit | source-verified |
| Exam | `workforce.ts:1051-1075` | 6,000-cent fee every attempt, pass or fail | source-verified |
| Wages | `src/farmbench/engine/labor.ts#settleWorkerPay`, payroll tool | accrued to `wagesPayableCents`, one `pay_payroll` debit | source-verified |
| Review withholding | `failedReviewWithholdingCents` (`labor.ts:444-462`) | failed unreviewed tasks escrow pay until `verify_task` | source-verified |
| Duty materials | manual round `pay` (`workforce.ts:521-527`); Night path none (F-CW-07) | inconsistent cost | source-verified |
| Incidents | `upsertWorkerSeam({incidentCount})`, workers-comp claim paths in `labour-management.ts` | premiums and claims post | source-verified |
| Quality to output | `workerSkillFactor` (`workforce.ts:1157-1177`) into harvest settlement | bounded ±10% skill and fatigue debit | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` | cash, receivables, payables on persisted state | source-verified |
| Year boundary | absolute-day ordinals in duties/cooldowns/contracts (`workforce.ts:1028-1046`, `:671-679`) | intervals survive rollover | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | bounded seams validated at the phase boundary | source-verified |

## Repeat cycle

Hire -> specialty -> certify -> assign -> review -> payroll is repeatable: exam attempts are bounded at 12 with a 7-day cooldown, duties are bounded at 16 and completions at 64 (oldest dropped), and task assignments retire after settlement. No runtime evidence proves a second cycle completes without a harness fault; that is **not re-probed**.

## Economic viability

Source-derived: hiring fee + wages + 125c training or 6,000c per exam attempt + duty materials; returns come from qualified work and a bounded (≤ ~10%) harvest-quality multiplier. Whether the crew pays for itself on seed `1` is **not established** and requires an authorized fixed-seed run.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
