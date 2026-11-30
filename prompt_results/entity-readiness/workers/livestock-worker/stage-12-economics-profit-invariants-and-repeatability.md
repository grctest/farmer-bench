# Stage 12 — Economics, profit, invariants and repeatability

Scope: reconcile livestock wages/night premiums/penalties/comp against herd-health and welfare actually achieved; report support and economics separately. `source-verified` mechanics; no runtime run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages | `ROLE_WAGE_BAND.livestock='livestock'` (`labour-management.ts:139-145`) | source-verified | 1600–2800¢ with catalog |
| Night premium | `TASK_KIND_SPECS` nightPremiumMultiplier 1.25 (`task-assignments.ts:56-71`) | source-verified | real premium |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified | quoted (LW-04) |
| Welfare loss | `beddingStalenessPenaltyPerDay` (`care.ts:337`) | source-verified | economic effect of missed chores |
| Ledger/NAV/invariants | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified | cash from ledger; no runtime check |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted seeds are dated, not livestock-worker economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | payroll, workforce, duty, observation tools |
| Registration / availability | respective registries |
| Handler | dispatcher → wage/duty/care handlers |
| Engine mutation | Night settles wages; herd welfare state changes |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | seams persist in source; durability not runtime-probed |
| Observation / alert | duty status/bedding age/wages disclosed |
| Ledger/NAV settlement | one wages line per `pay_payroll`; comp claims at Night |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific accounting (source-derived, not a run)

A livestock hand earns the band rate plus a 1.25× night premium on `night_check`/`lambing_watch`; welfare penalties from stale bedding and no-show losses reduce realized herd value. Wages accrue at Night with penalties quoted and cash debited at `pay_payroll`. Whether herd-health gains exceed wages plus penalties was not run.

## Findings

LW-06 (High), LW-03/LW-04 (Medium), LW-01/LW-02/LW-05 (Low), generic-reference caveat. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (authorized operator): fixed-seed 365-day run posts one wage line per settlement and stable NAV across year boundary.
- Negative: sub-skill health duty and stale bedding fail safely without cash mint.
- Probe status: **not run**; economic viability **not established**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-01`, `LW-02`, `LW-03`, `LW-04`, `LW-05`, `LW-06`. No runtime provider or full suite was run.
