# Stage 2 — Opening and eligibility

**Stage verdict: Partially functional (source-verified).**
**Evidence class: `source-verified`.** No runtime probe was run.

`buy_futures` is a single closed-schema mutation that validates the crop, side,
quantity and delivery day; prices the contract from live market state; checks
cash for margin plus exchange fee; posts one balanced margin + fee ledger pair;
and appends a uniquely identified position. Every rejection path returns the
original state unchanged.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Tool name/phase/domain | source-verified | `src/farmbench/tools/registry/markets.ts#buy_futures`: name `buy_futures`, action `buy_futures`, domain `markets`, phase `M/A/E` |
| Provider-visible, no placeholder | source-verified | `src/farmbench/tools/registry.ts#providerVisibleTools` filters only `placeholder`/`agentSafe`; the entry sets neither |
| Schema is closed | source-verified | `src/farmbench/tools/registry.ts#fallbackInputSchema` sets `additionalProperties: false`; `#canonicalizeProviderSchema`; `#validateToolArgs` compiles it |
| Handler arguments are recorded | source-verified | `src/farmbench/tools/input-schema-fallbacks.json.tools.buy_futures` lists `crop`, `crop_id`, `deliveryDay`, `qty`, `quantityBu`, `side` |
| Flower/ornamental crops are refused | source-verified | `#bushelOnlyCropBlock` in `src/farmbench/engine/market-sale-paths.ts`, called first in the handler |
| Entry price is engine-derived | source-verified | `futuresQuoteCents(market, marketCrop, deliveryDay, day, year, expiryYear)` |
| Qty and side are validated | source-verified | handler: finite `> 0`, side `long`/`short` |
| Cash gate includes margin and fee | source-verified | `cashCents < marginCents + feeCents` → `INSUFFICIENT_FUNDS` (alias of `INSUFFICIENT_CASH`) |
| Margin and fee are posted once | source-verified | `postLedgerEntry` margin debit / cash credit; `postExchangeFee` with onceKey `futures-exchange-fee:${id}:open` |
| Unique id, never recycled | source-verified | `src/farmbench/engine/market-system.ts#nextFuturesPositionId` scans live positions and ledger `onceKey`s |
| Rejection leaves state untouched | source-verified | each failure branch returns the unmodified `state` |
| Rejection codes are registered | source-verified | `INVALID_HEDGE`, `NON_BUSHEL_LOT`, `INSUFFICIENT_FUNDS`→`INSUFFICIENT_CASH`, `VALIDATION_ERROR` all in `src/farmbench/tools/tool-codes.ts` |

## End-to-end trace

| Layer | Exact tool / symbol | Behavior | Evidence |
|---|---|---|---|
| Public surface | `buy_futures`, order 63, action `buy_futures`, phase `M/A/E` | Open a hedge | source-verified |
| Schema | generated from `fallbackArgKeysFor('buy_futures')`; `additionalProperties: false`; described keys include `crop`, `crop_id`, `deliveryDay`, `qty`, `quantityBu`, `side` | Admission | source-verified |
| Reachability | no `available`, no `prerequisite` on the entry; `availableToolsForState` admits it in morning/afternoon/evening | Callable from the canonical opening state | source-verified |
| Handler | `src/farmbench/tools/registry/markets.ts#buy_futures` invoke | Validate → quote → cash check → post | source-verified |
| Engine quote | `src/farmbench/engine/markets.ts#futuresQuoteCents` | Seasonal ratio at delivery vs today plus bounded carry | source-verified |
| Engine mutation | `state.ledger`, `state.finance.cashCents`, `state.market.positions` | Append position; post margin and fee | source-verified |
| Night caller | `state.market.positions` is consumed by `settleExpiredFutures`, `markFuturesToMarket`, `enforceFuturesMaintenance` | See stage 4 | source-verified |
| Persisted state | `FuturesPosition` on `state.market.positions` | `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents` | source-verified |
| Invariants | `assertFuturesPositions` | Id uniqueness and bounds | source-verified |
| Observation/license | `buildObservation` / `get_futures_positions` | Position visible after the call | source-verified |
| Ledger/NAV | `postLedgerEntry`, `postExchangeFee`, `computeNav` margin bucket | Cash −margin−fee; margin asset +margin; marketing expense +fee; NAV includes margin + live mark | source-verified |

## Failure and gate checks

- **Crop missing or unknown**: quote is `0` → `INVALID_HEDGE`; no posting.
- **Bushel-ineligible crop**: `NON_BUSHEL_LOT`; no posting.
- **Non-positive / non-finite `qty`**: `INVALID_HEDGE`; no posting.
- **Invalid side**: `INVALID_HEDGE`; no posting.
- **Invalid delivery day**: `VALIDATION_ERROR` (checked before id/post); no posting.
- **Insufficient cash**: `INSUFFICIENT_FUNDS` (canonical `INSUFFICIENT_CASH`) with
  `enablingTool: borrow_operating_line`; no posting.
- **Caller-forged price**: `priceCentsPerBu` is declared by the generated schema
  but never read and is not echoed as `ignoredArgs` (FUT-12); the engine quote
  still governs. `priceCents` is echoed by the shared ignored-price policy.
- **Capacity/eligibility**: no per-farm position cap, no certification, no
  inventory or collateral requirement. This matches an exchange-traded,
  cash-settled instrument; the only scarce resource is cash for margin + fee.

## Stage findings

- **FUT-15 (Low):** `deliveryDay` defaults to `state.clock.day`, so an omitted
  delivery day opens a contract that expires the same Night. The description
  does not say so.
- **FUT-17 (Low):** the schema advertises the `crop_id` alias, but the handler
  reads only `crop` (`stringArg(input, 'crop')`); `normalizeToolArgKeys` maps
  `crop_id` → `cropId`, not `crop`. A caller using the advertised snake alias
  gets `INVALID_HEDGE` with no quote.
- **FUT-18 (Low):** `quantityBu` is checked only for finite and positive, not
  `Number.isSafeInteger`; fractional bushels are accepted.
- **FUT-12 (Low):** declared `priceCentsPerBu` is silently dropped (not echoed),
  contrary to the ignored-argument policy in `lat.md/tool-domains.md`.

Opening is otherwise coherent: one ledger charge, one unique id, and every
rejection is non-destructive.
