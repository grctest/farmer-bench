# Stage 7 — Settlement path

Question: call the specialty settlement tool and confirm cash/receivables reflect the gate outcome.

## What works

- **source-verified** `settle_specialty_contract` consumes the lot quantity,
  `consumeInventoryQuantity(state.inventory, lotId, quantity)`, and posts through
  `postSpecialtySettlement` (`markets-specialty.ts:1745-1800`):
  - `payable = round(payableCents * (1 + certificationPremiumPct/100))`;
  - a balanced entry debits `cash` and credits `crop_sales` for the payable;
  - `finance.cashCents` is refreshed from `accountBalanceCents(ledger, 'cash')`.
- **source-verified** A certification premium is resolved from persisted state via
  `resolveCertificationSale`; a withheld certification reason is reported, not paid
  (`markets-specialty.ts:1761-1778`).
- **source-verified** A failed gate exits before inventory consumption and before the ledger write.
  The only discounted path (canola feed diversion) consumes inventory and posts the discounted cash
  together (`markets-specialty.ts:1187-1215`).

## What is missing for an agent

- **source-verified** Settlement is immediate cash; there is no receivable variant, so a specialty
  delivery cannot model deferred payment. That is consistent with the rest of the spot/specialty
  channel but means "cash or receivable" is always cash here.
- **source-verified** The result payload does not echo the programme's expected unit or the
  post-settlement remaining lot quantity, so an agent must re-read inventory to verify.

No posting defect found: the entry is balanced and the tool result code is `OK` only after the
ledger write.
