# Stage 5 - Clawback: does `ecosystemPermanenceClawback` debit cash and reduce buyer standing?

## Intended

Early exit or reversal should recover paid credits: cash debit and a standing hit.

## Source

- `ecosystemPermanenceClawback` (`ecosystem-markets.ts:785-824`) is pure: it returns `clawbackCents` (twice the paid amount on a permanence breach, or the declared reversal percentage) with `status` and `reason`.
- `cancelEcosystemEnrollmentRecord` (`:602-621`) wraps it and returns a cancelled record, but is itself pure.
- `ecosystemPendingClawbackCents` (`:844-855`) is a preview, consumed only by `get_ecosystem_markets` (`advanced-systems.ts:307`).
- There is **no** registered cancel/clawback tool: `advanced-systems.ts` ecosystem tools are `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `get_ecosystem_markets` only.
- No ledger posting or counterparty/standing call exists in `ecosystem-markets.ts` (grep for `buyerStanding`/`counterparty` returns nothing).

## Assessment

Broken (F1, high): the clawback is advisory only. No live caller debits cash, cancels a record, or moves standing; `get_ecosystem_markets` merely shows `pendingClawbackCents`. Fix: add a `cancel_ecosystem_enrollment` tool that calls `cancelEcosystemEnrollmentRecord`, posts the clawback (`other_income` debit / `cash` credit, or an accounts payable leg when cash is short), records a standing/reputation hit if a buyer is intended, and stamps a once key so a replay cannot double-claw.

Runtime: not re-probed.
