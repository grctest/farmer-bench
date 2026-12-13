# Findings and fixes - futures-margin-liquidation farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## FM-1 - Maintenance floor keys off processor standing and can sit below the published 6% (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`
  (`:1227-1248`), used by `enforceFuturesMaintenance` (`:1356-1368`) and
  `depositFuturesMargin` (`:1312-1320`); key `COUNTERPARTY.processor`
  (`src/farmbench/engine/reputation.ts:28`).
- Why it matters: the factor `1 + (50 - score)/500` is 0.9 at score 100, so a
  position with a good processor standing is liquidated at 5.4% instead of the
  published `FUTURES_MAINTENANCE_MARGIN_RATE` 6% - the opposite of the source
  comment's claim that the published percentage is the baseline and poor
  standing only widens it. The standing of a livestock processor also has
  nothing to do with an exchange margin account.
- Exact fix: introduce a broker/exchange counterparty key and clamp the
  factor to `>= 1` (`max(1, 1 + (50 - score)/500)`), so the published rate is a
  true floor.
- Positive regression: at score 100 the floor equals
  `round(notional * 0.06)`; at score 0 it is larger.
- Negative regression: a neutral score (50) is unchanged.

## FM-2 - FuturesPosition comment says 4% maintenance (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/markets.ts:96-101` vs
  `:127-134`.
- Why it matters: an agent or developer reading the interface believes the
  liquidation threshold is 4%, which was the old value; the live constant is
  6%.
- Exact fix: update the comment (or remove the duplicated number and point at
  `FUTURES_MAINTENANCE_MARGIN_RATE`).

## FM-3 - `marginFloorCents` is persisted but undeclared and unread (Low)

- Evidence class: source-verified.
- File/symbol: written at `src/farmbench/engine/market-system.ts:1985-1993`;
  `FuturesPosition` (`src/farmbench/engine/markets.ts:97-125`) has no such
  field; no reader anywhere.
- Why it matters: dead state surface; the nightly mark report and the
  enforcement path recompute the floor independently, so the persisted value
  can silently disagree.
- Exact fix: declare it on the interface and read it in enforcement, or remove
  it from the persisted mark.

## FM-4 - Futures positions are unbounded (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets.ts:1245-1251`
  (`positions: [...(market.positions ?? []), position]`).
- Why it matters: an agent can open arbitrarily many positions, growing state
  and the Night loop without limit; every other persisted collection in this
  engine is bounded.
- Exact fix: cap open positions (e.g. 32) with a registered result code.

## Counts

Critical 0, High 0, Medium 1, Low 3.
