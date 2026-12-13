# Stage 11 - Failure modes

Stage verdict: **Partially functional**.

Each named failure has a specific, non-destructive outcome and an actionable recovery, except that the "missing named landlord ID" failure does not exist (the ID is present) and the negotiation decision is the agent's own.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| Missing named landlord ID | Does not occur: `landlord-hansen` exists and is the default (registry/leases.ts:452-465) - LL-01.
| Missed renewal deadline | Auto-renew with a 5% rent uplift (lease-engine.ts:1630-1636); recovery is `request_rent_renegotiation` named in the notice.
| Conservation breach | Ledger clawback (fines debit, cash/payable), once per lease-year (applyLeaseClawback, 1725-1800).
| Failed negotiation at expiry | Session expires after 14 days; `reopen_negotiation` re-anchors it (registry/leases.ts:700-760).
| Unpayable rent call | `mandatoryPaymentFailure` recorded, owner distress, receivable in NAV; `borrow_operating_line` is the enabling tool.
| Duplicate lease | `leaseIdentityConflict` refuses a second lease on the same parcel/id (lease-engine.ts:186-218; registry/leases.ts:480-490).
| Standing reset | Not implemented: standing never resets.

## Findings

- **LL-03 (Medium)** as above.
