# Stage 4 — Money postings

## Question

Do all cash and price fields remain non-negative safe integers after each posting?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (lines 7–11) says every money movement is a balanced posting and `postLedgerEntry` rejects unbalanced postings. `lat.md/finance.md#Credit and debt` and `lat.md/scoring.md#NAV and outcomes` read balances directly. `lat.md/invariants.md#Invariant hub` (line 11) requires ledger cash to equal `finance.cashCents` and non-negative safe-integer sweeps.

## What works

- `src/farmbench/engine/ledger.ts#postLedgerEntry` keeps `debitsCents`/`creditsCents` as `assertSafeInteger` sums (lines 166–167), and `assertLedgerBalanced` runs in the hub (`invariants.ts#assertLedger:697-711`), which also checks `accountBalanceCents(ledger,'cash') === finance.cashCents`.
- Seed-1 `sell_bulk_lot` probe (`posting.ts`): qty `100` on lot `L-002` (2000 kg) returned `OK`, `revenueCents: 3800`, cash `10,000,000 → 10,003,800` (safe integer), lot `2000 → 1900` kg, `hubAfterCommittedSale: "ok"`. Cash and price fields stayed whole.
- The same probe confirms the guard is real for that path: `sell_bulk_lot` rejects fractional `qty=1.5`, over-sale `qty=999999`, and negative `qty=-5` with `VALIDATION_ERROR`, leaving cash and lot quantity unchanged (`src/farmbench/tools/registry/manure.ts#sellBulkLot:61-74` uses `Number.isSafeInteger(quantityKg)` and `quantityKg > 0 && quantityKg <= lot.quantity`).
- A 1460-tick seed-1 dispatcher season ends with `cashCents: 8240845`, `debtCents` and `operatingLineCents` all safe integers, and `hubAssertionOk: true` (`main.ts` probe).
- `sell_spot` rejects negative quantity (`INVALID_SALE`, "sale quantity must be positive") and over-sale ("insufficient corn inventory") in the seed-1 `rate.ts` probe, so *negative quantities cannot be produced by over-sale on that path* — but see the fractional-quantity defect in stage 8 / F1.

## What is broken or missing for an AI agent

- **A fractional `sell_spot` quantity does corrupt the money side even though money stays whole.** The seed-1 `frac-sell.ts` probe sold `qty=1.5` from a 1000 kg corn lot: `grossRevenueCents: 677`, `netRevenueCents: 662`, cash `10,000,000 → 10,006,662`. `cashIsSafeInteger: true`, but the corresponding lot quantity became `998.5` (stage 8). The money field is safe; the inventory quantity it settled against is not.
- **Price fields are safe-integer-guarded, quantity fields are not.** `src/farmbench/engine/markets.ts#assertSaleAmounts:505-512` checks `Number.isSafeInteger(priceCentsPerUnit)` but only `Number.isFinite(quantity)`. The posting math `Math.round(paidQuantity * priceCentsPerUnit)` (`markets.ts:419`) always yields whole cents, which masks the underlying fractional quantity during settlement.
- `finance.cashCents` may legitimately go negative (overdraft) — the hub checks it is a safe integer (`invariants.ts:968-970`) but does not require `>= 0`; the "non-negative" part of the lens is therefore not a universal money invariant, only a per-field one.

## Fix

1. Add `Number.isSafeInteger(quantity)` to `assertSaleAmounts` in `src/farmbench/engine/markets.ts:505-512`; this makes every `sellSpotLot` caller (sell_spot, settle_elevator, direct/specialty channels, forward settlement, perennial fruit) reject fractional quantities before any posting.
2. Mirror the `sell_bulk_lot` validation pattern (`registry/manure.ts:61-74`) at other caller-supplied quantity boundaries: positive, safe-integer, and `<= lot.quantity`.
3. Add a regression test that a fractional spot-sale quantity neither posts cash nor mutates the lot, and document in `lat.md/finance.md#Ledger` that settlement alone does not guarantee quantity integrity.

## Evidence citations

`src/farmbench/engine/ledger.ts#postLedgerEntry:166-167`; `src/farmbench/engine/state/invariants.ts#assertLedger:697-711`, `#assertNonNegative:968-970`; `src/farmbench/engine/markets.ts#assertSaleAmounts:505-512`, `#sellSpotLot:376-444`; `src/farmbench/tools/registry/manure.ts#sellBulkLot:61-74`; probes `posting.ts`, `frac-sell.ts`, `rate.ts`.
