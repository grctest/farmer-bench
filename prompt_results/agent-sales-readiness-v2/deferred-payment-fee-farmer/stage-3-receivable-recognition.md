# Stage 3 — Receivable recognition

Question: does the sale book a state-derived receivable net of the live fee once, rather
than booking gross and deducting later?

## What works (source-verified)

- The deferred-pay delivery is booked through one code path: `settleDueForwardContracts`
  (`src/farmbench/engine/marketing-contracts.ts:973`) is called on every tick from
  `createMarketSystem` (`src/farmbench/engine/market-system.ts:569`).
- The delivery price is engine-derived: `reputationBasePrice` is `effectiveBasePrice ×
  standing.priceMultiplier` (lines 1302-1311), then grade-adjusted via
  `qualityAdjustedPriceCents` (line 1413-1416), and passed to `sellSpotLot` with
  `priceIsStateDerived = true` (lines 1420-1445).
- The proceeds account is chosen by contract type: `contract.type === 'deferred_pay' ?
  'receivables' : 'cash'` (`marketing-contracts.ts:1431`), and the payable amount is
  accumulated into `receivableCents` (lines 1453-1455). The contract moves to
  `pending_payment` with `receivableCents` set (lines 1558-1570).
- The ledger stays balanced (posting in `sellSpotLot`,
  `src/farmbench/engine/markets.ts:951-1080`; `assertStateInvariants` enforces the
  receivable term, `state/invariants.ts:1964-1988`).

## What is broken

- **The receivable is booked gross, not net of the live fee.** Because
  `deferredPayStorageFeeCents` has no caller (see stage 2), this stage books
  `receivableCents = revenueCents` and never subtracts the fee. The contract therefore
  carries the full sale price from delivery to payment.
- `sellSpotLot` has a guard that `settlementAccount === 'receivables' && revenueCents < 0`
  must throw (`markets.ts:1074-1080`) but no fee term exists to make that guard meaningful.
- The fee is also absent from the settlement receipt: `forwardSettlementReceipt`
  (`marketing-contracts.ts:117-130`) reports `grossCents = revenueCents + penaltyCents`,
  `dryingFeeCents`, `penaltyCents`, `netCents = settlementCents`, and no storage-fee line.

## Runtime probe (seed 1)

1. `sign_marketing_contract` → `FWD-0-1-0001`, price 460, delivery day 10, payment day 40.
2. Injected a 1000 bu corn lot into inventory and set clock to day 10 morning; called
   `end_phase` (tick advances; the market system runs with the completed clock).
3. Result: contract `status: 'pending_payment'`, `deliveredQuantity: 1000`,
   `receivableCents: 460000`, `settlementCents: 460000`; `cash` unchanged (10,000,000);
   ledger `receivables` +460,000.
4. No storage-fee debit appears; the expected 1000 bu × 1 month × 5¢ = 5,000¢ is nowhere
   in the ledger, receipt, or contract.

## Status

- Evidence class: `runtime-probed (seed 1)` + `source-verified`.
- Outcome: **partially works** — recognition is single, state-priced and once, but it is
  gross (fee missing), so the "net of the live fee" requirement fails.
- Findings: F-01 (High), F-02 (Medium).

