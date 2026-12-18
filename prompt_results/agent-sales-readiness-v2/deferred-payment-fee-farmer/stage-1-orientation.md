# Stage 1 — Orientation before the sale is accepted

Question: does status expose the deferred term, the storage-fee schedule, the
collection day and the counterparty standing **before** a deferred-pay sale is
accepted?

## What the docs promise

- `lat.md/marketing-channels.md#Forward contracts and collections` says
  forward-family contracts are engine-priced, that `signForwardContract` clamps
  caller terms and reports ignored arguments, and that the deferred-pay storage
  band lives in `CONTRACT_FEE_BANDS` beside HTA/basis/min-price fees.
- `lat.md/tool-catalog.md#Provider schema surface` and
  `lat.md/tool-domains.md#Ignored argument policy` promise that every declared
  tool argument is honoured, echoed or rejected, and that a provider schema
  exposes the arguments the handler reads.
- `lat.md/tools.md#Observations` promises compact sales slices with bounded
  views, and `lat.md/marketing-channels.md` says marketing observation keeps the
  latest signal and fee menu visible.

## What actually works

- **Counterparty standing is visible before signing.**
  `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:442`)
  returns `counterpartyStanding`, `blacklistedBuyers` and `defaults`; the
  observation contracts/buyerStanding slices
  (`src/farmbench/engine/observe-views.ts:1749-1788`,
  `src/farmbench/engine/observe-views.ts:1902-1938`) project the same data with
  `priceMultiplier`, `termsMultiplier` and `blacklistCause`.
- **After a contract exists, its deferred terms are readable.**
  `get_contract_terms` (`src/farmbench/tools/registry/quotes.ts:722-775`)
  spreads the whole `ForwardMarketingContract`, so `paymentDay`,
  `paymentYearIndex` and `receivableCents` are visible; `get_contract_settlement`
  (`quotes.ts:778-813`) repeats `receivableCents` and status.
- **A collection deadline appears once the receivable exists.**
  `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:626-653`) pushes a
  `contract_payment` deadline with the receivable amount and
  `enablingTool: get_contract_settlement` while the contract is
  `pending_payment`.

## What is broken or missing for an AI agent

1. **The deferred term cannot be expressed through the provider schema.**
   `sign_marketing_contract`'s provider schema omits both `type` and
   `paymentDay` (probe below). The handler reads them
   (`src/farmbench/tools/registry/markets.ts:504`, `:613-621`) and the engine
   rejects a deferred contract without a valid payment day
   (`src/farmbench/engine/marketing-contracts.ts:435-438`), so the model must
   guess undeclared keys to make `deferred_pay` work. `paymentDay` appears
   nowhere in the tool description or any fee menu.
2. **The storage-fee schedule is not exposed before acceptance (or ever).**
   `contractFeeBandMenu` (`src/farmbench/engine/marketing-contracts.ts:57-90`)
   lists HTA lock/roll/shortfall, basis and min-price lines but not
   `deferredPayStorage`. The same incomplete menu feeds
   `get_contract_terms` (`quotes.ts:750`), `get_negotiation_status`
   (`src/farmbench/tools/registry/advanced-systems.ts:207`), the contracts
   observation slice (`observe-views.ts:1922-1926`) and every forward
   settlement receipt (`marketing-contracts.ts:130`). An agent therefore cannot
   see bushels × months × rate before accepting.
3. **The collection day is only discoverable after booking**, and only while
   the contract is `pending_payment`. A `defaulted` deferred contract with a
   receivable gets no `contract_payment` deadline (`observe-alerts.ts:626-629`
   skips it), even though the payment branch will still collect it.
4. **There is no cash-versus-deferred comparison.** `deferred_pay` is priced at
   the signing-day spot (`marketing-contracts.ts:601`) while a plain forward
   gets `forwardOfferPriceCents` (+450 bps, `marketing-contracts.ts:135`,
   `:395-408`); no readout shows that difference, and no fee shows the cost of
   waiting.

## Evidence

Fixed-seed/registry probe (no test run):

```
PROVIDER_KEYS=action,amountCents,...,basis,basisCentsPerUnit,...,delivery_day,
delivery_slot,...,floor,floorPriceCentsPerUnit,...,qty,quantity,... (abridged; no `type`, no `paymentDay`)
HAS_PAYMENT_DAY=false
VALIDATION_KEYS_HAS_PAYMENT_DAY=true
```

Live-caller chain for the omission:
`src/farmbench/tools/registry/markets.ts:437` (`sign_marketing_contract`) →
`src/farmbench/tools/registry.ts:435-465` (`fallbackInputSchema`) →
`src/farmbench/tools/registry.ts:392-413` (`mutationToolArgKeys` drops any
fallback key whose words are absent from the tool description) →
`src/farmbench/tools/input-schema-fallbacks.ts:1401-1420`
(`fallbackArgKeysFor` returns the JSON keys `type`/`paymentDay` for this tool).

## Fix

- Add an explicit `inputSchema` to the `sign_marketing_contract` entry in
  `src/farmbench/tools/registry/markets.ts` declaring `type` (enum
  `forward|deferred_pay|hta|basis|min_price`) and `paymentDay`/`payment_day`,
  with an `if type = deferred_pay then required paymentDay` clause; or, at
  minimum, name `type` and `payment day` in the description so
  `mutationToolArgKeys` keeps them.
- Add a `deferred_pay_storage` line to `contractFeeBandMenu` (with a
  per-bushel-per-month unit) so every menu and receipt above exposes the
  schedule.
- Include `(receivableCents ?? 0) > 0` contracts in `namedDeadlines`
  regardless of status, and label the deferred-pay price/term delta next to a
  forward offer in the sales observation slice.
