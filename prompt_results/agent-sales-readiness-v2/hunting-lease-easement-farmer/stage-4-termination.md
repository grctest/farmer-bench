# Stage 4 — Termination and duty enforcement

**Question:** does termination apply the 0.2 clawback and clear the field, and is a missed duty observable?

## What the design promises

`lat.md/land-water.md#Reconsidered land enterprises`: `terminateLandEnterprise` "frees the field with a published clawback", and `EARLY_EXIT_CLAWBACK_SHARE` is 0.2. `lat.md/finance.md#Ledger`: every posting balances. `lat.md/land-water.md#Leases` is the sibling notice/duty model for leases.

## What exists

- `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` (379-474): refuses unknown id (`UNKNOWN_ID`) or an expired term (`PRECONDITION_FAILED`), computes `clawback = round(annualPayment × 0.2)`, posts `profile.accountId` debit against `cash` (capped at positive cash) and `accounts_payable` for the remainder, appends a `LandEnterpriseCycle`, and for restricting kinds deletes `enterpriseUse` and `enrolledAcres`.
- `#honourLandEnterpriseDuty` (477-540): refuses unknown enrollment (`UNKNOWN_ID`), expired term, unknown duty (`UNKNOWN_DUTY`), an already breached/acknowledged duty (`ALREADY_RESOLVED`) or a late one (`DUTY_OVERDUE`), else stamps `acknowledgedYearIndex/Day` and emits a notice.
- `#advanceLandEnterpriseNight` (548-654): sweeps expired terms, then for each unhonoured duty past its due day posts `round(annual × 0.2 × breached/duties)` with the same cash/payable split, marks `breached: true` and emits `LAND_ENTERPRISE_BREACH`.
- Live caller: `src/farmbench/engine/events.ts` line 1234 calls `advanceLandEnterpriseNight(next, clock)` from the events system's Night pass (events run before agronomy in `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`).
- Observability: `#landEnterpriseAlerts` returns a medium-severity duty alert with `enablingTool: 'honour_land_enterprise_duty'`, a high-severity breach alert, and the observation fan-in at `src/farmbench/engine/observe-views.ts` line 5057 publishes them.

Fixed-seed probe (seed `1`, full 40-acre easement, cash before 10,260,000c):

```
day-121 Night breach: cash 10,208,000c (-52,000c)
  notice: "Conservation easement: Easement Stewardship unhonoured; 52000c clawed back"
terminate after breach: OK, cash 10,156,000c (-52,000c again)
  reported amountCents: -52,000
re-enroll hunting lease on the same field-year: PRECONDITION_FAILED
```

## What works

- Termination is a real mutation: the field is freed (`enterpriseUse` and `enrolledAcres` deleted), cash is reduced, and the shortfall becomes `accounts_payable` instead of being forgiven or blocking the exit (also pinned by `tests/unit/engine/enh-eco-clawback.test.ts`).
- The duty is enforced at Night with a notice, a persisted `breached` flag and a single posting (a second Night pass is a no-op, pinned by `tests/unit/engine/v3-owned-fixes.test.ts`).
- Honouring before the due day avoids the clawback and clears the enabling hint.
- The same-year cycle guard blocks the re-enroll/terminate cash loop on one field (probe: `PRECONDITION_FAILED`).

## What is broken or missing

1. **A breach plus termination claws back 40%, not 20%.** The Night breach takes 20% and leaves the enrollment active; `terminateLandEnterprise` then takes another 20% with no awareness of the earlier clawback. The probe lost 104,000 cents on a 260,000-cent payment. The status preview still reports only `-52,000` before termination, and `LandEnterpriseCycle.clawedBackCents` records 52,000 even though 104,000 was taken. The invariant at `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` (1888-1958) only checks `clawedBack <= paid`, so the understatement passes validation.
2. **The breach alert names the wrong enabling tool.** `src/farmbench/engine/observe-alerts.ts` maps `LAND_ENTERPRISE_BREACH: 'enroll_land_enterprise'` (line 4481). After a breach, `enroll_land_enterprise` always refuses (an active enrollment still occupies the field), so the agent is pointed at a guaranteed dead end; the only real remedy is `terminate_land_enterprise` (or reading status).
3. **The duty is a free acknowledgement.** Honouring posts no cash, consumes no owner or crew hours, creates no work order, and has no connection to a safety or stewardship mechanic. The hunting-lease "safety" duty cannot produce an injury or a wildlife outcome; the easement "stewardship" duty cannot change soil, cover or erosion. The only cost is forgetting the deadline, and even then the penalty is a 20% haircut that leaves 80% of the payment.
4. **No enabling tool on land-enterprise refusals.** The tool handlers return dynamic `result.code` refusals with only `{ fieldId, kind }` or `{ id }` data; `PRECONDITION_FAILED` from a duplicate enrollment or `DUTY_OVERDUE` from a late honour name no next tool. `scripts/enabling-tools-baseline.json` records `src/farmbench/tools/registry/land-enterprises.ts#<dynamic>: 3` as accepted debt.
- **5. Natural expiry is invisible.** `#sweepExpiredLandEnterprises` removes the enrollment at the year boundary without a cycle record or a notice, so the agent's status history cannot show that a term ended normally.
- **6. `cycles` is unbounded.** `LandEnterpriseState.cycles` grows with every termination and has no cap or pruning, unlike the enrollment cap of 12 (`FOUNDATION_BOUNDS.maxLandEnrollments`); over multi-year runs it is unbounded state.

## How to fix

- Make the clawback cumulative and single-record: in `#terminateLandEnterprise`, subtract any clawback already posted for the enrollment (e.g. record `clawedBackCents` on the enrollment or in the cycle at breach time) and disclose the net in `#landEnterpriseClawbackPreviewCents`. Alternatively, end the enrollment at breach so termination is impossible afterwards.
- Record the breach clawback in the cycle (or a separate field) so status history reconciles to the ledger; extend `assertLandEnterpriseState` to check the sum of clawbacks against posted `land-enterprise` postings.
- Change the `LAND_ENTERPRISE_BREACH` mapping in `src/farmbench/engine/observe-alerts.ts` to `terminate_land_enterprise`.
- Give the duty operational substance: a work order (owner/crew hours) or a real safety/stewardship mini-event, and let the hunting-lease safety duty interact with the existing safety or wildlife systems.
- Add `enablingTool` to each refusal: duplicate enrollment → `terminate_land_enterprise`; `DUTY_OVERDUE`/`ALREADY_RESOLVED` → `get_land_enterprise_status`/`terminate_land_enterprise`; `UNKNOWN_ID`/`UNKNOWN_DUTY` → `get_land_enterprise_status`.
- Record a cycle and a notice on natural expiry; cap `cycles` (e.g. retain the newest 12 per year/field or prune to active plus the last N).

## Evidence

- `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise`, `#honourLandEnterpriseDuty`, `#advanceLandEnterpriseNight`, `#landEnterpriseAlerts`, `#landEnterpriseClawbackPreviewCents`.
- `src/farmbench/engine/events.ts` (1234); `src/farmbench/engine/observe-alerts.ts` (4481); `src/farmbench/engine/observe-views.ts` (5057); `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` (1888-1958).
- Fixed-seed probe (seed `1`) quoted above.
