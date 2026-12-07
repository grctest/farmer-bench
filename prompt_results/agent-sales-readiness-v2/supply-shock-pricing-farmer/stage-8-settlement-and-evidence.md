# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the re-quote landing in cash, receivables,
NAV or buyer standing, or is the shock cosmetic?

**Verdict: Partially functional / Not verifiable for the 365-day outcome.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Input purchase cash | prepaid debit + cash credit at quoted cost | `src/farmbench/engine/input-market.ts:920-932` |
| Delivery | prepaid -> inventory at due day | `input-market.ts:1048-1132` |
| Ration refund | cash debit / prepaid credit | `src/farmbench/engine/supply-shocks.ts:474-489` |
| Cash rebalance | `accountBalanceCents(ledger,'cash')` | `supply-shocks.ts:516-523` |
| Notices | start/expire/ration/ETA | `supply-shocks.ts:631-651`, `inputs.ts:451-468` |
| Sale price effect | none | `src/farmbench/engine/market-rhythm.ts:218` |
| NAV effect | inventory value = amount paid | `input-market.ts:1099-1111` |
| Buyer standing | shock path does not touch it | `input-market.ts:977-985` (supplier settlement standing only) |

## Trace

A shock raises the unit price of an input order, so the cash debit and the
inventory value at delivery both rise. Rationing shrinks the order and refunds
the difference to cash. Supplier settlement standing is updated for the order
(`withSupplierSettlementStanding`), but there is no buyer-standing effect from a
shock and no sale price effect.

## What works

- The re-quote is not cosmetic on the *input* side: it changes cash, prepaid,
  inventory value and supplier standing through real ledger postings.
- Ration refunds are balanced and re-derive cash.

## What cannot be verified

- Whether a seed-42/365-day run actually rolls a fuel or fertilizer shock (the
  annual probabilities are 0.05 and 0.08) cannot be asserted without running the
  harness, which is not authorized. It is a probabilistic, non-guaranteed event.
- No sale-side settlement exists to observe, by design.

## Fix

If the persona must reliably experience a shock in one year, add a scenario/config
knob (already available as `shockFrequencyMultiplier`) and expose it in the
opening scenario, or add an `arm_supply_shock` tool analogous to
`arm_disaster_campaign`.

## Evidence class

source-verified for mechanics; 365-day outcome not re-probed.
