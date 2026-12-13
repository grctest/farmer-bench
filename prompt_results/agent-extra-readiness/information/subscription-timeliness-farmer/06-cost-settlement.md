# Stage 6 - Cost settlement

Verdict: **works**. The subscription price and the visit cost are real cash debits.

## What the stage promises

The visit cost is a real cash debit, not merely displayed.

## What the code does

- Subscription purchase: `subscribe` (`info-economy.ts:452-550`) calls
  `payCash(state, offer.costCents, ...)` (515-519) and `addOwnerHours`
  (520). `payCash` posts a ledger entry and recomputes the cash balance
  (`src/farmbench/tools/registry/info-common.ts:55-82`).
- Advice visit: `get_advice` posts `professional_fees` debit / cash credit for
  `visitCostCents` when positive (info-advice.ts:627-646), and the returned
  state carries the recomputed cash (682-690).
- Waiver: `visitCostCents = advisedVisitCostCents(...)` (445-450), so a
  covered source posts no entry (627-629 `visitCostCents <= 0` branch).

## What works

- Both the subscription price and the residual visit fee settle through the
  ledger; nothing is display-only.
- Insufficient cash is rejected before any charge (info-economy.ts:503-514;
  info-advice.ts:487-497).

## What is missing

- The subscribe response reports `expiresAt: addInfoDays(current, durationDays)`
  (info-economy.ts:543-548), one day after the persisted inclusive expiry
  `startedAt + durationDays - 1` (`createActiveSubscription`,
  info-subscriptions.ts:108-123). Metadata only; the charge is unaffected
  (finding SUB-02).

Runtime: **not re-probed**.
