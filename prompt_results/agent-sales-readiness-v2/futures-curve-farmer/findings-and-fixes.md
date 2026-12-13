# Findings and fixes - futures-curve farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## FC-1 - Futures position ids can duplicate after a close (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets.ts:1202` and
  `src/farmbench/tools/registry/advanced-systems.ts:1596`
  (`FUT-<year>-<day>-<positions.length + 1>`); consumers
  `src/farmbench/tools/registry/markets.ts:1277-1286` (close by id),
  `src/farmbench/engine/market-system.ts:1280-1284` (margin deposit by id),
  `src/farmbench/tools/registry/advanced-systems.ts:1490-1498` (roll by id).
- Why it matters: open two positions, close the first, open another on the
  same day: the new position reuses the surviving id. `findIndex` then targets
  the older contract, so a close, deposit or roll can mutate the wrong
  position; rolling filters by id and would remove both.
- Exact fix: derive ids from a monotonic counter or a collision-checked
  suffix, using the existing `uniqueNoticeId`-style helper.
- Positive regression: open/close/open yields three distinct ids.
- Negative regression: existing ids keep their format for a fresh run.

## FC-2 - `CONTRACT_FEE_BANDS` is not the futures fee authority (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibrated-finance.ts:37-45`; futures fee
  `src/farmbench/engine/markets.ts:166-182`; posting
  `src/farmbench/engine/markets.ts:184-206`; contract fee posting
  `src/farmbench/engine/marketing-contracts.ts:4`, `:62-68`.
- Why it matters: the prompt's named constant prices forward-family contract
  fees, not exchange-traded futures. Futures pay a flat 1 bp exchange fee with
  no tenor dependence, so an agent cannot be charged differently for a 30-day
  and a 270-day contract on the same notional.
- Exact fix: either add a tenor-aware exchange-fee band and document it, or
  state explicitly in `lat.md` that futures fees are tenor-neutral.

## FC-3 - Curve rows do not name the contract year (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/quotes.ts:185-195`.
- Why it matters: `futuresQuoteCents` internally rolls a delivery day behind
  today into next year's contract
  (`src/farmbench/engine/markets.ts:719-726`), but the returned row carries only
  `crop`, `deliveryDay`, `quoteCents`. An agent comparing tenors cannot tell
  which year a row belongs to, and a day-30 row in December is next year's.
- Exact fix: include `deliveryYearIndex` in each row (the helper already
  resolves it).

## Counts

Critical 0, High 0, Medium 1, Low 2.
