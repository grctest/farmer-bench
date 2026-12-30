# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Four fixed-seed probes were executed; every claim below is backed by the
`source-verified` chain or the `runtime-probed` evidence named.

## Docs read

- `README.md` (root)
- `lat.md/finance-night.md` — especially `#Insurance and payroll`
- `lat.md/finance.md` — especially `#Night settlement`
- `lat.md/community-welfare.md` — especially `#Owner work capacity`, `#Community standing`, `#Cooperatives`
- `lat.md/simulation.md` (tick ordering) and `lat.md/scoring.md` (NAV reads) for context

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/delegation.ts#advanceDelegationNight` | yes | yes | yes | `src/farmbench/engine/labor-system.ts` (lines 560, 673, 686) |
| `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` | yes | yes | yes | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 562) |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | `src/farmbench/engine/systems.ts#createStandardSystems` (line 286) |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes | yes | `src/farmbench/engine/labor-system.ts` (line 1000) |
| `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | yes | yes | yes | `src/farmbench/engine/finance-system.ts` (line 161) |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | yes | yes | yes | `src/farmbench/engine/finance-system.ts` (line 160) |
| `src/farmbench/engine/delegation.ts#nightAutoVerify` | yes | yes | yes | `delegation.ts#advanceDelegationNight`, `delegationPolicyObservations` |
| `src/farmbench/engine/delegation.ts#delegationPolicyObservations` | yes | yes | yes | `src/farmbench/engine/observe.ts` (line 6501) |
| `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` | yes | yes | yes | `src/farmbench/engine/labor-system.ts` (line 996) and `tools/registry/labor-performance.ts` |
| `src/farmbench/engine/labor.ts#ownerWorkOutcome` | yes | yes | yes | **none** (public re-export + tests only) — see F2 |
| `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | yes | yes | yes | `tools/registry/finance.ts#get_upcoming_obligations`, `observe-views.ts`, `observe-alerts.ts` |

## Live-caller chains

- `createStandardSystems` (`systems.ts:231`) pushes `createLaborSystem` (272),
  `createMarketSystem` (278) and `createFinanceSystem` (286); `runTick`
  (`tick.ts:93`) calls `validateSystemOrder` (`tick.ts:149`) and throws on any
  out-of-order system name.
- Hired-labour Night: `createLaborSystem.run` → `advanceDelegationNight`
  (`labor-system.ts:686`) → per-worker `settleWorkerPay` (`labor-system.ts:1000`)
  → `runNightDomainPasses(..., delegationAdvanced=true)` →
  `advanceWorkerPerformanceNight` (`labor-system.ts:562`).
- Owner-only Night: `createLaborSystem.run` → `runNightDomainPasses` (665) →
  `advanceDelegationNight` (560) → `advanceWorkerPerformanceNight` (562).
- Finance Night: `createFinanceSystem` (`finance-system.ts:128`) →
  `insuranceBillingNight` (160) → `payrollPenaltyNight` (161) →
  `insuranceSettlementNight` (162) → tax audit → … → `covenantsNight` (190).
  `payrollPenaltyNight` reads `labour.wagesPayableCents` and
  `labour.payrollOverdueDays` only.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/finance-night.md#Insurance and payroll` | yes |
| `lat.md/finance.md#Night settlement` | yes |
| `lat.md/community-welfare.md#Owner work capacity` | yes |

## Probes (fixed seed `1`)

| Probe | Surface | Result |
|---|---|---|
| `probes/probe-fail-closed-review.seed1.ts` | dispatcher (`hire_worker`, `assign_task`, `get_observation`, `end_phase`, `verify_task`, `end_day`) | accepted critical task fails at the first Night; 4000c withheld; notice `CRITICAL_TASK_REVIEW_FAILED`; `verify_task(ok)` releases to `wagesPayableCents` |
| `probes/probe-foreman-autonomy-projection.seed1.ts` | dispatcher (`hire_worker`, `assign_report`, `set_autonomy_policy`, `assign_task`, `get_observation`, `end_phase`) | `delegationPolicies` projects `pendingCritical: 0` before Night while `reviewBacklog` is 1; Night then fails (autoVerify false) or auto-verifies (autoVerify true) the ticket |
| `probes/probe-reorder-pass-order.seed1.ts` | engine systems + `runTick` | `runTick([finance, labor])` throws; swapping within the Night changes `payrollPenaltyAssessedCents` from 2326 to 1374 and cash by 952c |
| `probes/probe-year-fail-closed.seed1.ts` | `endPhase` over `[createLaborSystem(), createFinanceSystem()]` for 365 days | branch A (unreviewed) ledger balanced, 467000c withheld, NAV 11755350c; branch B (reviewed, unpaid) reaches terminal insolvency at day 187 |

## Year-scale limitation

The full standard-system tick costs ~5.4 s in this container (`endPhase` on a
fresh seed-1 run), so a 1460-tick full year would take ~2 hours and was not
run. The 365-day probe above drives the shipped labour and finance systems over
the real clock for 365 days and reports the ledger balance and `computeNav`
result; it does not run climate, scheduler, agronomy, livestock, machinery or
markets. `docs/reference/scripted-year-baseline.json` was inspected and its
driver (`src/farmbench/runner/scripted-day-loop.ts`) never hires a worker or
assigns a task, so it does not cover this slice.

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Zero-live-caller anchors: 1 (`ownerWorkOutcome`, F2)
- lat.md references unresolved: 0
- Runtime probes executed: 4

