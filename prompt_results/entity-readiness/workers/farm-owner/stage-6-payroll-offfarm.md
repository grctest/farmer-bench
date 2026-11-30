# Stage 6 — Payroll, unpriced labour and off-farm income (owner)

Scope: verify `settleWorkerPay` skips the owner, overtime is economically visible without minting cash, and off-farm income is a real blocked settlement line. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner wage skipped | Night `settleWorkerPay` iterates employed hired hands (`labor-system.ts:1055-1078`); owner cost 0 (`labor.ts:428,562-567`) | source-verified | no owner wage expense |
| Overtime visible | `OWNER_OPERATOR_BANDS.overtimeMultiplier = 1.5` (`labor.ts:437-440`) | source-verified | used in Night/field-work passes |
| Off-farm income gate | `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) | source-verified | zero when owner unavailable |
| Night seam | `applyHouseholdNight` (`labor-system.ts:571-638`) | source-verified | stores income/shortfall on `householdSeam` |
| Ledger posting | household draw (`:580-598`), disability pay (`:505` area) | source-verified | **no off-farm income cash line** (OWN-03) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `pay_payroll`, `advance_one_day` |
| Registration / availability | labor-payroll registry |
| Handler | `tools/registry/labor-payroll.ts` |
| Engine mutation | Night accrues wages payable; household seam updated |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `householdSeam`, ledger-derived cash |
| Observation / alert | seam reports `offFarmIncomeCents`/`ownerAvailable` |
| Ledger/NAV settlement | draw and comp claims post; off-farm income does not post (OWN-03) |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-03 (Medium, no ledger line), OWN-04 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive (after fix): available owner's off-farm income posts exactly one cash credit and raises NAV.
- Negative: injured owner's income is 0, no line posts, no double posting.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-03`, `OWN-04`. No runtime provider or full suite was run.
