# Stage 12 — Economics, profit, invariants and repeatability

Scope: reconcile operator wages/overtime/penalties/no-show against work completed and report support and economics separately. `source-verified` mechanics; no runtime run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages/overtime | `ROLE_WAGE_BAND.operator='machinery'` (`labour-management.ts:139-145`), three fixed overtime paths | source-verified | 1800–3200¢, 1.5× once |
| Penalties/comp/no-show | `payrollPenaltyCents`, `workersCompPremiumCents`, `noShowProbFor` | source-verified | priced losses |
| Losses vs work done | `OPERATOR_EXHAUSTED`/injury gates, cold-start/calibration penalties | source-verified | blocked/delayed work has economic effect |
| Ledger/NAV | `postLedgerEntry`, `scoreFarmRun` | source-verified | wages post once; NAV includes cash |
| Invariants | `assertStateInvariants` | source-verified | seam validation; no runtime check |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted seeds are dated, not operator economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | payroll, workforce, scheduling, work-order tools |
| Registration / availability | respective registries; operators default capacity |
| Handler | dispatcher → wage/workforce/delegation handlers |
| Engine mutation | Night settles wages with catalog multiplier on all paths |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | seams persist in source; durability not runtime-probed |
| Observation / alert | status discloses wage, fatigue, certs, blocked work |
| Ledger/NAV settlement | one wage posting per settlement; comp claims at Night |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific accounting (source-derived, not a run)

An operator at the machinery band accrues regular pay plus 1.5× for hours above shift on all three paths (`labor-system.ts:894-898`, machinery-configure, `field-work.ts:826`). `payrollPenaltyCents` compounds on late payroll, `workersCompPremiumCents` adds cover; no-show/injury remove capacity without pay. Whether completed-work revenue exceeds these costs was not run.

## Findings

OPE-01 (Low), generic-reference caveat; OPE-02/OPE-03 resolved. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (authorized operator): fixed-seed 365-day run pays wages once per night with correct overtime and stable NAV across year boundary.
- Negative: uncertified spray or over-cap hours leave cash unchanged; missing cert does not mint/siphon cash.
- Probe status: **not run**; no profitability claim.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-01`. No runtime provider or full suite was run.
