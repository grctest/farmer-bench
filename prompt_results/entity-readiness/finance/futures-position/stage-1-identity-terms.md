# Stage 1 - Identity and terms

Entity: `futures position` (Futures, a marked-to-market futures position with margin).
Evidence class: source-verified unless labelled otherwise. Runtime behaviour: not re-probed.

## What the entity is

`FuturesPosition` is a persisted record on `MarketState.positions` with `id`, `crop`,
`expiryDay`, `expiryYearIndex`, `quantityBu`, `side` (`long|short`), `entryPriceCents`,
`marginCents`, plus nightly mark fields (`markCents`, `unrealizedCents`, `lastMarkDay`,
`lastMarkYearIndex`) and margin-call fields (`marginCallDeadlineDay`,
`marginCallYearIndex`). Source: `src/farmbench/engine/markets.ts#FuturesPosition`.

The position is cash-settled financial state: `settleExpiredFutures` moves no bushels and
`futuresSettlementEntries` only posts margin release and P&L. It is not a physical-delivery
or financing instrument. Source-verified: `src/farmbench/engine/market-system.ts#settleExpiredFutures`.

## Terms and their authority

| Term | Published value | Authority | Caller-settable? |
| --- | --- | --- | --- |
| Initial margin | `FUTURES_INITIAL_MARGIN_RATE = 0.08` | `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | No: `buy_futures` computes `marginCents` from the engine quote and notional |
| Maintenance margin | `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` | `src/farmbench/engine/markets.ts#FUTURES_MAINTENANCE_MARGIN_RATE` | No: `futuresMaintenanceFloorCents` derives the floor |
| Daily carry | `FUTURES_CARRY_BPS_PER_DAY = 0.6` | `src/farmbench/engine/markets.ts#FUTURES_CARRY_BPS_PER_DAY` | No: `futuresQuoteCents` applies it |
| Convergence horizon | `FUTURES_CONVERGENCE_DAYS = 120` | `src/farmbench/engine/markets.ts#FUTURES_CONVERGENCE_DAYS` | No: legacy compatibility constant only; the mark prices from the entry quote authority |

The underscore aliases `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS`
are single-sourced forwards to the canonical constants, not a second authority
(`src/farmbench/engine/markets.ts`). This confirms the prompt's remaining caveat FUT-03 as
resolved-by-design; it is not re-reported.

## Readout

`get_futures_positions` (`src/farmbench/tools/registry/quotes.ts`, order 75) is phase `*`,
read-only, and derives per-position `markCents`, `unrealizedPnlCents`,
`initialMarginAtMarkCents`, `maintenanceFloorCents` from `futuresMarkPriceCents` and
`futuresMaintenanceFloorCents`, with `marginBasis: 'mark'`. No rate, price, premium or
deadline is accepted from the caller: the tool's handler takes no pricing argument and the
schema fallback keys for `get_futures_positions` carry no pricing fields
(`src/farmbench/tools/input-schema-fallbacks.json`).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Terms are constants in markets.ts | `#FUTURES_INITIAL_MARGIN_RATE`, `#FUTURES_MAINTENANCE_MARGIN_RATE`, `#FUTURES_CARRY_BPS_PER_DAY`, `#FUTURES_CONVERGENCE_DAYS` | source-verified |
| Underscore aliases forward to canonical constants | same file, alias block | source-verified |
| Entry price is engine-derived | `markets.ts#futuresQuoteCents`; `registry/markets.ts` `buy_futures` | source-verified |
| Readout exposes mark-based values | `registry/quotes.ts#getFuturesPositions` | source-verified |

## Verdict

Fully functional for identity and terms. No finding in this stage. The terms are
state/catalog-derived and exposed; nothing in the open or read paths accepts a caller rate,
price or deadline.
