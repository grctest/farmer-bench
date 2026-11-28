# Stage 6: Payroll, unpriced labour and off-farm income

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Partially functional (OWN-03 Medium, OWN-04 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner wage skipped | `settleWorkerPay` call only over employed hired workers (`labor-system.ts:1040-1075`); owner cost 0 (`labor.ts:280,414-419`) | source-verified | no cash wage posted for owner |
| Overtime visible | `OWNER_OPERATOR_BANDS.overtimeMultiplier = 1.5` (`labor.ts:289-292`) | source-verified | used in Night/field-work passes; catalog provenance estimate/low (OWN-04) |
| Off-farm income gate | `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) | source-verified | zero when owner unavailable via `ownerAvailableFromState` (`owner-health.ts:41-43`) |
| Night seam | `applyHouseholdNight` (`labor-system.ts:571-640`) | source-verified | stores `offFarmIncomeCents`/`shortfallPerDay` on `householdSeam` |
| Ledger posting | `postLedgerEntry` calls in labor-system (`:505`, `:581`) | source-verified | draw expense and disability pay posted; **no off-farm income cash line** (OWN-03) |
| NAV | `scoreFarmRun`/ledger reconciliation | source-verified | owner labour never a cash outflow; off-farm income not in NAV as cash |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `pay_payroll`, `advance_one_day` tools handle hired wages; no tool posts owner wages. |
| Reachable | Owner-only farm has no employed hands, so payroll loop settles nothing. |
| Executed | Night `settleWorkerPay` over hired hands only; household pass computes off-farm income and shortfall. |
| Effective | Owner wage expense is absent by construction; injury zeroes off-farm income. |
| Observable/recoverable | `householdSeam` reports `offFarmIncomeCents`/`ownerAvailable`; status/alerts name the gate. |
| Settled/durable | Ledger-derived cash persists; off-farm income remains a seam value only (OWN-03). |
| Repeatable/economical | Deterministic accounting; no fixed-seed run. |

## Stage-specific trace

`applyHouseholdNight` posts the nightly household **draw** as a `utilities` debit / `cash` credit (`labor-system.ts:581-589`) and disability sick pay (`:505`), but off-farm income only reduces `shortfallPerDay` and is stored on `householdSeam` (`:610-635`). An injured owner's income is zero via `ownerOffFarmIncomeCents`, so the seam reflects the block — but no cash line makes it visible to NAV (OWN-03).

## Stage findings and fixes

OWN-03 (Medium), OWN-04 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (after fix): an available owner's off-farm income posts exactly one cash credit and raises NAV.
- Negative: an injured owner's income is 0, no line posts, and no double posting across nights.
- Probe status: **not run**.
