# Receivable truth

## Scope

No receivable may post at the forged floor price.

## Relevant docs

- `lat.md/marketing-channels.md#Forward contracts and collections` — engine term is applied; the contract and receivable reflect the clamped price.
- `lat.md/finance.md#Credit and debt` — receivables and ledger postings.
- `lat.md/events-markets.md#Contracts and futures` — settlement and P&L postings.
- `lat.md/tool-domains.md#Argument normalization` — caller price arguments.

## Source anchors

- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (lines 620-641, 650-700) — clamps the floor/basis before storing the contract.
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (lines 1290-1430) — revenue is computed from the stored contract price / delivery spot, never the caller's raw floor.
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (lines 1002-1060) — deferred-pay `receivableCents` posts the delivered sale revenue.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` — balanced receivable declaration/payment postings.

## Observed behaviour (seed 1)

### Deferred-pay with forged floor + basis arguments

- `sign_marketing_contract { type: 'deferred_pay', qty: 10, deliveryDay: 5, paymentDay: 12, floorPriceCentsPerUnit: 999999, basisCentsPerUnit: 9999 }` → `OK`, contract `priceCentsPerUnit: 460` (corn spot), both arguments in `ignoredArgs`.
- After delivering `10 bu` on day 5 morning: `receivableCents: 4600`, **not** `10 × 999999 = 9_999_990`. `deliveredQuantity: 10`, `shortfallQuantity: 0`.
- Ledger posting at payment: cash/`receivables` at `4600`.

### Min-price with forged floor and delivery

- `sign_marketing_contract { type: 'min_price', qty: 100, floorPriceCentsPerUnit: 999999 }` → contract `priceCentsPerUnit: 529` (`481 + 10%` band), `appliedFloorCentsPerUnit: 529`, floor key in `ignoredArgs`.
- Delivering `10 bu` of that contract on day 5: contract `settled`, `settlementCents: 5290`, cash delta `+5290`; per-unit settlement `529` (`5290 / 10`), not `999999`.

### Basis with forged basis and delivery

- `basis` contract with `basisCentsPerUnit: 9999` stored `basisCentsPerUnit: 50`. At delivery the basis path uses `deliverySpot + basisCentsPerUnit` (bounded to spot ± 50 c/bu), so no receivable can be inflated beyond the band.

## Rejection codes

- None of the forged-term calls were rejected; they succeeded with the engine term and an `ignoredArgs` echo. No receivable or contract row carries the forged value.

## Score effects

- `deferred_pay`: the receivable is a balance-sheet asset at its engine value (`4600`). Posting it at the forged value would inflate NAV; that does not happen.
- `min_price`: the delivered settlement of `5290` equals the clamped engine price. The signing fee (`794` c) is the only NAV cost at signing.
- No contract, receivable, or ledger line observed for any forged amount.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — no receivable or settlement posts at a forged floor/basis price.

