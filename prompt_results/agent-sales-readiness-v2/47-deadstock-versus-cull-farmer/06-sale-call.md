# Stage 6 — Sale call

**Verdict: Works, with quote drift.**
Calling `manage_livestock action:sell` through the dispatcher settles the engine-derived cull quote:
caller-supplied prices are not expressible in the provider schema and are echoed if a direct caller
sends them. The weak point is the read side: the observation cull row, `get_cull_quote` and
`cull_livestock` each compute a *different* number from the one the sale pays.

## What the docs promise

- `lat.md/tools.md#Dispatcher sessions`: `invokeTool` enforces budgets, validation, idempotency and
  transcript recording; handlers return replacement state that is committed only after checks.
- `lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy`: every declared argument is
  honoured, echoed in result data, or rejected with `unsupportedArgs`; no silent ignores.
- `lat.md/tools.md#Tool contracts and perception`: `fallbackArgKeysFor` filters advertised
  caller-price aliases from `IGNORED_SALE_PRICE_ARGS` and the livestock/specialty denylists.
- `lat.md/marketing-channels.md#Direct channels`: the channel price is the market quote handed to
  settlement; standing is applied once.

## What the code does

- Dispatch: `manage_livestock` is one registry entry
  (`src/farmbench/tools/livestock/livestock.ts:88-102`), invoked through
  `src/farmbench/runner/dispatcher.ts#invokeTool` → `invokeToolCore` → handler.
- Schema: `fallbackArgKeysFor('manage_livestock')`
  (`src/farmbench/tools/input-schema-fallbacks.ts:1401-1420`) merges the generated key table with
  `COMMON_TOOL_ARG_KEYS`, then filters `REJECTED_PRICE_ARG_KEYS` (`:752-762`) unless the tool is in
  `PRICE_ARGS_USED_BY_TOOL` (`:783-793`). `manage_livestock` is not, so `priceCentsPerHead` is not
  advertised.
- Handler: `sellLivestock` reads `priceCentsPerHead` / `priceCentsPerKg` only to echo them in
  `ignoredArgs` (`registry-livestock.ts:2742-2752`), and computes `priceCentsPerHead` from state
  (`:2753-2801`). `cullClass` can only be set when its discount weight is lower than the state
  class (`:2764-2772`); `monthsLate` can only increase (`:2773-2780`).
- Terms: commission from `auctionFeeSchedule` against settled buyer standing, shrink inside
  `transport.payoutMultiplier` (`:2815-2923`).
- Idempotency: the dispatcher keys calls by `callId` + content hash
  (`lat.md/tools.md#Dispatcher sessions`), so a replay of the same call returns the cached envelope.

## What works

- Engine quote is authoritative at settlement; caller marks are not.
- The provider schema makes a caller price unexpressible at all, which is stronger than a runtime
  ignore.
- Sale proceeds are posted to cash and book value written down in one balanced entry; buyer
  standing moves through the single `recordSaleReputation` accessor.
- The committed seed-1 dispatcher artifact shows a cull call returning `OK` with balanced ledger
  and a positive cash debit (`docs/reference/scripted-year-baseline.json`).

## What is broken or missing for an AI agent

1. **Four cull quotes, one settlement.**
   - `sellLivestock` pays `settledCullPrice × procedureMultiplier × welfareMultiplier`
     (`registry-livestock.ts:2790-2801`).
   - `cull_livestock` pays `defaultCullPriceCentsPerHead × transportMultiplier`
     (`animal-care.ts:1068-1086`) with no cull-class curve, catalog floor, procedure or welfare.
   - `get_cull_quote` (`src/farmbench/tools/registry/quotes.ts:424-482`) reads `avgWeightKg` from
     the **caller** (defaulting to a species constant) and trusts a caller `cullClass`, so it can
     quote a prime price for an aged animal and ignores the herd's persisted weight.
   - The observation `culls` row (`observe-views.ts:1554-1587`) uses
     `defaultCullPriceCentsPerHead` + curve but no catalog floor, procedure or welfare.
   An agent planning on any of the first three sees a different number from what the sale pays.
2. **`get_cull_quote` names `cull_livestock` while the observation names
   `manage_livestock action:sell`** for the same herd, so the agent is sent to two different
   settlement bases.
3. **The quote does not disclose the sale gate.** `get_cull_quote` returns a price for a herd with
   deadstock, quarantine or withdrawal because it never calls `livestockSaleGate`.
4. **`animalIds` cannot be expressed** in the provider schema (stage 5, finding 3), so the
   per-animal quote branch of `liveSaleListedPriceCentsPerHead` is unreachable natively.
5. **`commissionBps`/`shrinkPct` are advertised in the generated key table but ignored.** The
   handler echoes them (`:2821-2823`), which satisfies the echo policy, but an agent that sends
   them gets no effect and must read `ignoredArgs` to notice.

## Fixes

- Make `cullQuoteForHerd` the single quote used by `sellLivestock`, `cull_livestock`,
  `get_cull_quote` and the observation slice; have it take `(state, herd, animalIds)` and return
  `{priceCentsPerHead, cullClass, monthsLate, source, gate}`.
- In `get_cull_quote`, drop the caller `avgWeightKg`/`cullClass` authority (echo them as ignored)
  and include `livestockSaleGate` result plus `enablingTool`.
- Align `enablingTool` for the same herd across the quote and observation surfaces.
- Add `animalIds` to the provider key surface (stage 5 fix).
- Add a parity test later under `lat.md/tests` that each quote equals the sale price on a fixture
  herd.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Caller price filtered from schema | `input-schema-fallbacks.ts:752-762,783-793,1401-1420` | source-verified |
| Caller price echoed by handler | `registry-livestock.ts:2742-2752,3008` | source-verified |
| Settlement quote from state | `registry-livestock.ts:2753-2801` | source-verified |
| Other quote authorities | `animal-care.ts:1068-1086`; `quotes.ts:424-482`; `observe-views.ts:1561-1584` | source-verified |
| Committed seed-1 cull probe | `docs/reference/scripted-year-baseline.json` → `livestock_cull_auction` | committed-artifact |
