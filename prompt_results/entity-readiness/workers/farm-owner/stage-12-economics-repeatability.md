# Stage 12 — Economics, profit, invariants and repeatability (owner)

Scope: reconcile an owner-only year plus a hired-crew year through unpriced labour, overtime, blocked off-farm income and NAV; report support and economics separately. `source-verified` mechanics; no runtime run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Zero-cost labour | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:428`) | source-verified | no owner wage expense |
| Overtime / expenses | `OWNER_OPERATOR_BANDS` (`:437-440`), household draw (`labor-system.ts:580-598`) | source-verified | catalog-derived band; draw posted once |
| Off-farm income | `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) | source-verified | injury-blocked, seam-only (OWN-03) |
| Ledger/NAV | `postLedgerEntry`/`accountBalanceCents`, `scoreFarmRun` | source-verified | cash from ledger; no owner outflow |
| Invariants / Night | `assertStateInvariants`, `createLaborSystem` (`labor-system.ts:719`) | source-verified | seam validation; no runtime check |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted seeds are dated, not owner economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | payroll, household, observation, work-order tools |
| Registration / availability | respective registries |
| Handler | `tools/registry/labor-payroll.ts`, `observe.ts`, `scheduler.ts` |
| Engine mutation | Night settles hired wages, writes owner wellbeing/injury/household seam |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | ledger-derived cash and persisted seams; no fixed-seed snapshot |
| Observation / alert | status/observation disclose hours, fatigue, injury, span; recovery tools named |
| Ledger/NAV settlement | owner labour absent; off-farm income not a cash line (OWN-03) |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific accounting (source-derived, not a run)

An owner-only farm posts no owner wage because `settleWorkerPay` iterates employed hired hands only. The household draw is a posted expense; off-farm income reduces a computed shortfall but never credits cash (OWN-03). Whether an owner-only season balances its books depends on non-owner revenue, which was not run. No profitability claim is made.

## Findings

OWN-03 (Medium), OWN-04 (Low), generic-reference caveat. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (authorized operator): fixed-seed 365-day owner-only run posts zero owner wages, one draw line per night, stable NAV across the year boundary.
- Negative: injured owner's income is 0; retired owner's work orders stay queued with no cash mint.
- Probe status: **not run**; economic viability **not established**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-03`, `OWN-04`. No runtime provider or full suite was run.
