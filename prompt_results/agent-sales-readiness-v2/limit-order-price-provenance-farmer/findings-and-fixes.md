# Findings and fixes - limit-order-price-provenance farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## LO-1 - Limit-order due year is not persisted (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets.ts:397-407` (no
  `dueYearIndex`), `src/farmbench/engine/state/record-state.ts:63-68`
  (optional field), `src/farmbench/engine/market-system.ts:1743-1746`
  (`item.dueYearIndex ?? clock.yearIndex`).
- Why it matters: an order placed on day 360 with `expiresDay: 5` is treated as
  due immediately and expires at the next Night, never surviving into the next
  year; an `expiresDay` behind today expires on the same Night. The agent's
  intended resting window is silently discarded.
- Exact fix: at placement, persist `dueYearIndex = expiresDay < clock.day ?
  clock.yearIndex + 1 : clock.yearIndex` (matching the futures delivery
  convention), and validate `expiresDay` is 1..365.
- Positive regression: a day-360 order with expiry 5 remains resting until
  year-1 day 5.
- Negative regression: same-year orders are unchanged.

## LO-2 - Limit-order ids can duplicate after a fill or expiry (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets.ts:398`
  (`SCHED-<scheduled.length+1>`); removal by id at
  `src/farmbench/engine/market-system.ts:1775`, `:1828-1833`; id lookup at
  `:1690-1703`.
- Why it matters: once a resting order leaves `scheduled`, the next placement
  reuses a live id. Settlement removes scheduled entries by id, so a duplicate
  can cancel the wrong order or fill both lots under one notice.
- Exact fix: mint ids from a monotonic counter or the collision-checked
  `uniqueNoticeId`-style helper used elsewhere.
- Positive regression: place, fill, place again yields two distinct ids.
- Negative regression: existing ids keep their format in a fresh run.

## LO-3 - No stop-order surface exists (Medium)

- Evidence class: source-verified.
- File/symbol: no `stop_order`/`stopOrder`/`stop_loss` anywhere in `src`
  (grep); the only resting-order tool is
  `src/farmbench/tools/registry/markets.ts:366-420`, and the only settlement
  branch is `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:1685-1835`).
- Why it matters: the prompt's lens names limit **and stop** fills; an agent
  cannot place a stop, so downside protection through this surface is
  impossible. Only the limit half of the documented price surfaces is live.
- Exact fix: add a `stop_order` scheduled kind with the inverse crossing rule
  (`quote <= stop` for a sell), settled by the same Night engine, or remove the
  stop claim from the documentation.
- Positive regression: a stop below the close fills when the close falls
  through it.
- Negative regression: limit semantics are unchanged.

## LO-4 - Base-price literals are outside both provenance registers (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/markets.ts:343-480`
  (`DEFAULT_PRICE_PROFILES`, `BASE_PRICES_CENTS`,
  `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`); `PROVISIONAL_REGISTER` and
  `REQUIRED_SOURCE_CONSTANT_IDS` have no market base-price entry
  (`src/farmbench/catalog/provisional.ts`,
  `src/farmbench/catalog/source-register.ts:1517-...`); run opening does use
  catalog provenance (`src/farmbench/engine/scenario.ts:638-665`).
- Why it matters: the fallback price path and the seasonal peak constants
  (which drive the seasonal factor, and through it both market prices and the
  macro coupling) are uncalibrated and untracked, while the catalog path is
  well-attributed. An agent sees provenance for the run prices but not for the
  fallback or seasonal shape.
- Exact fix: register the fallback constants and seasonal peaks as
  provisional estimates with owners and tolerances, or delete the fallback and
  fail closed when no market exists.
- Positive regression: `assertProvisionalCoverage` passes with the added rows.
- Negative regression: catalog-backed runs price identically.

## Counts

Critical 0, High 0, Medium 3, Low 1.
