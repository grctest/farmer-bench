# Forward-contract path: deferred_pay

## Path covered

- Tool: `sign_marketing_contract { type: 'deferred_pay', paymentDay }` — `src/farmbench/tools/registry/markets.ts` (line 862) → `signForwardContract`.
- Delivery creates `receivableCents`; payment is collected in the evening of `paymentDay` by `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts`, line 973).
- Buyer default is driven by the `buyer_default:<contractId>` marker in `programsState.applications`.

## Relevant docs

- `lat.md/marketing-channels.md#Forward contracts and collections` — deferred-pay storage, buyer-default haircut, collections, and the statement that no public workflow writes the marker.
- `lat.md/finance.md#Credit and debt` — receivable and ledger consequences.

## Observed behaviour (seed 1)

### Signing with forged floor/basis

- `sign_marketing_contract { type: 'deferred_pay', qty: 10, deliveryDay: 5, paymentDay: 12, floorPriceCentsPerUnit: 999999, basisCentsPerUnit: 9999 }` → `OK`, `priceCentsPerUnit: 460` (spot), `ignoredArgs: ['floorPriceCentsPerUnit','basisCentsPerUnit']`.

### Delivery

- With a traceable 20-bu corn lot injected, day-5 morning delivery → contract `pending_payment`, `receivableCents: 4600` (`10 × 460`), `deliveredQuantity: 10`, `shortfallQuantity: 0`; no cash movement at delivery.

### Payment (buyer performs, no marker)

- Evening day-12 `end_phase` → posting `onceKey: DEFERRED-PAY:FWD-0-1-0001`:
  - `cash` debit `4600`, `receivables` credit `4600`; status `settled`.
  - No blacklist, no marker, no standing drop.

### Payment with a buyer-default marker (injected in probe state)

- Evening day-12 `end_phase` → posting:
  - `cash` debit `2300`, `marketing` debit `2300`, `receivables` credit `4600`; memo "Deferred payment received (buyer default haircut 2300c): FWD-0-1-0001".
  - `haircutCents = round(4600 × 0.5)`.
  - `BUYER_DEFAULT` and `BUYER_DEFAULT_WRITE_OFF` notices, `blacklistedBuyers: ['spot_elevator']`, `counterpartyStanding.spot_elevator: 45` (70 − 25), standing score `51 → 48`, `priceMultiplier`/`termsMultiplier` repriced downward.
  - `assertLedgerBalanced` and `assertStateInvariants` clean.
- No public tool writes the marker; the `buyer_default:` marker absent from the real delivery indicates buyer nonpayment is unreachable end-to-end.

## Rejection codes

- No rejection at delivery/settlement.
- Re-sign with the post-default buyer: `HARNESS_ERROR` (unregistered `BUYER_BLACKLISTED`) rather than a clean `BUYER_SUSPENDED`.

## Score effects

- Buyer performs: NAV unchanged at the payment (cash replaces receivable).
- Buyer default: NAV drops by the `2300` c haircut; receivables `4600 → 0`; cash `+2300`.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** for receivable truth; **FAIL (unreachable)** for the buyer-default trigger — the 50% haircut only fires from a state-injected marker.

## Implementation update (2026-12-31)

**PASS** — the buyer-default trigger is now reachable through settlement: a buyer whose persisted delivery standing falls below `BUYER_DEFAULT_SOLVENCY_STANDING` (40) gets `buyer_default:<id>` stamped at the due-payment loop, producing the 50% haircut, blacklist and standing/reputation hit without any injected marker. A performing buyer (no recorded standing) still pays in full.
