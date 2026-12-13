# Stage 2 - Opening and eligibility

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Public tool and schema

- Tool: `buy_futures` (`src/farmbench/tools/registry/markets.ts`, order 63, domain
  `markets`, phase `M/A/E`, not read-only).
- Accepted keys in the generated fallback schema: `crop`, `deliveryDay`, `qty`,
  `quantityBu`, `side` (`src/farmbench/tools/input-schema-fallbacks.json`). Both quantity
  aliases are handled (`numberArg(input,'qty', numberArg(input,'quantityBu',0))`).

## Gates checked by the handler

1. Crop must not be an ornamental: `bushelOnlyCropBlock(crop)` returns a named rejection
   (`src/farmbench/engine/market-sale-paths.ts#bushelOnlyCropBlock`). `corn_early` maps to the
   `corn` market series.
2. Delivery day must be an integer in 1..365 (`VALIDATION_ERROR` with `{deliveryDay}`).
3. Quantity must be finite and > 0 (`INVALID_HEDGE`).
4. Side must be `long` or `short` (`INVALID_HEDGE`).
5. The engine term-structure quote must be > 0 (`INVALID_HEDGE` with reason
   `no futures quote available`).
6. Cash must cover initial margin plus the exchange fee (`INSUFFICIENT_FUNDS` with
   `enablingTool: 'borrow_operating_line'` and `requiredCents`).

Nothing is posted before every gate passes: the ledger entries are created only after the
cash check. A rejected opening therefore returns the input state unchanged.

## What opening posts

- Margin: debit `margin`, credit `cash` for `marginCents = max(1, round(notional*0.08))`
  (`postLedgerEntry`, memo `Futures margin: <id>`).
- Exchange fee: `postExchangeFee` debits `marketing`, credits `cash`, once-keyed
  `futures-exchange-fee:<id>:open`.
- Position pushed onto `market.positions` with a computed id, dates and side.

`finance.cashCents` is re-derived from the ledger after the postings, not decremented by hand.

## Eligibility/capacity gaps

- There is no capacity or position-count limit, and no phase-specific eligibility beyond
  `M/A/E`. This is permissive but not a defect for a cash-settled instrument.
- An unknown crop string gets `marketPrice = 0` (`src/farmbench/engine/markets.ts#marketPrice`
  returns `pricesCents[crop] ?? 0`) and is rejected as `INVALID_HEDGE`; no phantom contract
  is opened.

## ID generation - finding

`id = FUT-<year>-<day>-<positions.length+1>` (`registry/markets.ts:1202`). Because the suffix
is the live array length, closing a position and opening another the same day reuses an
existing id (open A=001, B=002, close A, open C -> 002 again). This is reported as FUT-04
(High) in `findings-and-fixes.md`.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Tool registered once, phase M/A/E | `registry/markets.ts` `buy_futures` entry | source-verified |
| Schema admits crop/deliveryDay/qty/quantityBu/side | `input-schema-fallbacks.json` (`buy_futures`) | source-verified |
| Rejections are pre-posting | handler order in `buy_futures` | source-verified |
| Margin is 8% of engine notional | `#FUTURES_INITIAL_MARGIN_RATE`, `buy_futures` | source-verified |
| Duplicate id after same-day close/open | `registry/markets.ts:1202` count-based suffix | source-verified (code path) |

## Verdict

Partially functional: opening is gated, priced and posted once, and a rejection posts
nothing, but position identity is not unique after a same-day close/open (FUT-04).
