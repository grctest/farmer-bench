# Stage 12 — Economics, profit, invariants and repeatability

Scope: reconcile driver wages/freight/fuel/penalties/comp against grain actually delivered and settled; report support and economics separately, hired haul separate from CONTRACTOR hauling. `source-verified` mechanics; no runtime run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages | `ROLE_WAGE_BAND.logistics='logistics'` (`labour-management.ts:139-145`) | source-verified | 1700–3000¢ with catalog |
| Freight/fuel/queue | `buildSettlementTicket` (`elevator.ts`), queue idle cost (`tools/registry/logistics.ts`), fuel burn (`machinery.ts`) | source-verified | real charges |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified | quoted (LG-04) |
| No per-diem | no per-diem ledger line | source-verified | genuine absence |
| Ledger/NAV/invariants | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified | cash from ledger; no runtime check |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted seeds are dated, not driver economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | payroll, logistics, sale, observation tools |
| Registration / availability | respective registries |
| Handler | dispatcher → haul compliance → inventory/ledger mutation |
| Engine mutation | Night settles wages; grain moves to buyer |
| Scheduler/Night caller | `createLaborSystem` and finance Night passes |
| Persisted state / invariants | seams persist in source; durability not runtime-probed |
| Observation / alert | skill/CDL/hours/fuel/load/queue disclosed |
| Ledger/NAV settlement | one wages line per `pay_payroll`; freight/shrink via sale path; no per-diem |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific accounting (source-derived, not a run)

A driver at the logistics band accrues wages with penalties quoted and cash debited at `pay_payroll`; freight and shrink settle through the sale path, fuel burn and queue idle cost are real charges, and per-diem is absent by design. Hired-haul economics are not merged with CONTRACTOR hauling. Whether delivered-grain revenue exceeds these costs was not run.

## Findings

LG-06 (High), LG-03/LG-04 (Medium), LG-01/LG-SEAM/LG-05 (Low), generic-reference caveat. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (authorized operator): fixed-seed 365-day run posts one wage line per settlement and stable NAV across year boundary.
- Negative: CDL failure, overload or empty fuel leave inventory and cash unchanged.
- Probe status: **not run**; economic viability **not established**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LG-01`, `LG-03`, `LG-04`, `LG-05`, `LG-06`, `LG-SEAM`. No runtime provider or full suite was run.
