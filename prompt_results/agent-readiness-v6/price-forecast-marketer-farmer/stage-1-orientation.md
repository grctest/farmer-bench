# Stage 1 — Orientation

Goal: read current prices, seasonal/report context, noisy cash bids, weight-class advice, inventory and delivery windows before any timing decision.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_market_prices` (order 19), `manage_markets` (order 114.0) and `get_observation` (order 0) are single registered entries in `TOOL_REGISTRY`; duplicate names throw at construction. `source-verified`. |
| Reachable | pass | All three are `phase: '*'` or `'M/A/E'` with no `prerequisite` and no `available` gate. `manage_markets` is a `markets` domain tool with no enterprise prerequisite. `source-verified`. |
| Executed | pass (source path) | `manage_markets` dispatches `enable`/`calendar`/`bid`/`weight` directly; `get_market_prices` returns state; `get_observation` calls `buildObservation`. `source-verified`. No runtime probe. |
| Effective | pass | `cashBidCents` derives a 2% band from the persisted close (never caller), `weightClassAdvice` reads persisted `avgWeightKg` for a herd, quotes use `spotQuoteForLot` (state-derived). `source-verified`. |
| Observable / recoverable | pass | `marketRhythmStatus` exposes `enabled` from the persisted seam, `nextReport`, applied reports; `marketRhythmAlerts` feed observation alerts; invalid calls return typed codes (`UNKNOWN_CROP`, `UNKNOWN_LOT`, `VALIDATION_ERROR`) with an enabling tool. `source-verified`. |
| Settled / durable | n/a (read stage) | `get_market_prices` is read-only; `manage_markets enable` writes the `extendedSystems.marketRhythm` seam, which survives ticks and is read by `marketRhythmStatus`. `source-verified`. |
| Repeatable / economical | pass | Orientation has no cash cost; `get_market_prices` is free and phase-free. `source-verified`. |

## Trace

### `get_market_prices`

| Field | Detail |
|---|---|
| Schema | No hand-written schema; generated closed schema from `fallbackArgKeysFor('get_market_prices')`, narrowed by `readToolArgKeys` (only allow-listed identity/paging keys — a simple `{}` call is valid). `acceptsDryRun: false` (observe domain). |
| Registry / availability | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 19); phase `'*'`; `domain: 'observe'`; read-only by `get_` prefix; no `available`/`prerequisite`. |
| Handler | `invoke: (state) => ({state, code: 'OK', data: state.market ?? createMarketState()})`. |
| Engine mutation | none. |
| Persisted state | reads `FarmState.market` (`MarketState`: `pricesCents`, `basePricesCents`, `priceProfiles`, `lastClose`, `closeHistory`, `contracts`, `positions`, `priceProvenance`). |
| Invariants / observation | read-only path; `get_observation` also carries saleable-lot `spotQuoteCentsPerUnit` (built by `buildSalesObservationSlices`). |
| Settlement / NAV | none (a read). |
| Evidence | `source-verified` (`input-schema-fallbacks.ts#fallbackArgKeysFor` reading; handler in `observe.ts`). |
| Note | PFM-13: returns the entire `MarketState`, including up to `MARKET_CLOSE_HISTORY_LIMIT` = 3,650 close rows and every open contract. |

### `manage_markets` — `action: calendar | bid | weight` (+ `enable`, stage 5)

| Field | Detail |
|---|---|
| Schema | Generated closed schema (mutation) from handler keys; notable admitted keys: `action`/`verb`, `crop|cropId|crop_id`, `lotId|lot_id`, `species`, `herdId|herd_id`, `weightKg|weight_kg`. `phase: 'M/A/E'`. `acceptsDryRun: true` (`domain:'markets'`). |
| Registry / availability | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (order 114.0); no `available`; no prerequisite. `isAgentAdmitted` true (not placeholder). |
| Handler | `switch (action)` in the same entry; every branch returns `{state, code, data}`; unknown action → `VALIDATION_ERROR {action}`. |
| Calendar | `marketRhythmStatus(state)` → `{enabled, source:'persisted-state', appliedReports, nextReport?:{id,day,daysUntil}}`, plus the literal `MARKET_REPORTS` and `alerts: marketRhythmAlerts(state).map(a=>a.id)`. `nextReport.daysUntil` wraps `delta+365`; reports are sorted by daysUntil then id. `source-verified`. |
| Bid (unbound) | Requires `crop` else `VALIDATION_ERROR {field:'crop'}`; `bushelOnlyCropBlock` first; missing quote → `UNKNOWN_CROP` with `available`; `cashBidCents(state, crop, seed)` = `round(current * (0.98 + cadence*0.04))` clamped ≥1, seeded on `'markets.report'` at coordinate `bid:<crop>:<yearIndex>:<phase>`. Returns `bidCents`, `unit` (`marketPriceUnit`), `spotQuoteCentsPerUnit` (the current close), `spreadCentsPerUnit`, `bidBasis:'market-close'`. |
| Bid (lot-bound) | `lotId` must match a `quantity>0` lot else `UNKNOWN_LOT`; non-bushel lot → `NON_BUSHEL_LOT` (from `bushelOnlyLotBlock`); optional crop mismatch → `VALIDATION_ERROR`; `spotQuoteForLot(state, lot.id)` then `cashBidCents(..., quote.priceCentsPerUnit)`; returns the full quote plus `bidBasis:'lot-quote'`, `enablingTool:'sell_spot'`. |
| Weight | `marketRhythmSpecies` maps `cattle|feedlot|beef_cow_calf|dairy_cow`→cattle and `hog|swine|pig`→hog. With `herdId`: must exist (`UNKNOWN_ID`), herd species must be cattle/hog, weight is persisted `herd.avgWeightKg` (`weightSource:'herd-state'`) and caller species must match. Without herd: `weightKg > 0` required (`VALIDATION_ERROR` + `enablingTool:'get_herd_status'`). `weightClassAdvice` returns `{cls:'light'|'target'|'heavy', advice:'wait'|'finish'|'sell', targetKg}`; on `sell` with a herd, adds `recommendation` (cull quote × head) and `enablingTool:'send_to_processing'` with `enablingArgs:{herdId, headCount}` and `outlets` for `send_to_processing`, `cull_livestock`, `manage_livestock`. |
| Engine mutation | none for all four actions (only `enable` mutates state, see stage 5). |
| Calls | `cashBidCents` and `weightClassAdvice` in `src/farmbench/engine/market-rhythm.ts`; `spotQuoteForLot` in `src/farmbench/engine/markets.ts`; `cullQuoteForHerd` in the livestock registry. |
| Observation | `marketRhythmAlerts` (≤7-day warning, only when seam is enabled) merges into observation `alerts`; `marketRhythmStatus` also via `get_input_market.marketStatus.rhythm`. |
| Settlement / NAV | none (quotes and advice are advisory reads; `sell_spot` re-prices from state). |
| Evidence | `source-verified`. |

### `get_observation`

| Field | Detail |
|---|---|
| Schema | Generated read schema; phase `'*'`; `domain: 'observe'`; no prerequisite. |
| Handler | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0) → `buildObservation(...)`. |
| Effective content for this persona | Saleable-lot slices include `spotQuoteCentsPerUnit` and grade/basis; `alerts` include `marketRhythmAlerts` and advice-expiry alerts; `deadlines` include open contract delivery dates (`namedDeadlines` → `schedule_delivery`); `info` slice exposes advice sources, retained reads, pending advice; `marketReport` is present only when the rhythm seam is enabled and carries `forecastSubjects`/`forecastCount`/`forecastSpreadPct` (PFM-07 resolved) marked `settlementInput:false`; `v6.forecast` mirrors the same. |
| Evidence | `source-verified` (`observe.ts` ~289 / ~5840; `observe-views.ts#marketRhythmAlerts`). |

## Gaps / notes for this stage

- **PFM-13 (Low):** `get_market_prices` returns the whole `MarketState` (including `closeHistory`, 3,650 rows max) instead of a projected price/season/report read. A daily caller can pull a large payload. Fix: project `pricesCents` + `priceProfiles` + `lastClose` + `spikeMultiplier` (and expose `closeHistory` behind a bounded `days`/`limit` filter like other reads).
- Weight advice is live-animal only (`cattle`/`hog`), which is intentional (the persona runs no livestock), and returns clear errors outside that domain.

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| Prices readable in every phase | yes (`get_market_prices`, phase `*`) | source-verified |
| Seasonal/report context readable | yes (`manage_markets calendar` + `marketRhythmStatus`) | source-verified |
| Noisy bid is state-derived, never caller | yes (`cashBidCents` band on persisted close) | source-verified |
| Weight-class advice uses persisted herd weight | yes (`herd.avgWeightKg`) | source-verified |
| Inventory / delivery windows observable | yes (saleable-lots + `namedDeadlines`) | source-verified |
| Runtime behaviour | not re-probed | — |

## Post-remediation status (2026-12-31)

PFM-13 is implemented and verified: `get_market_prices` now projects `pricesCents`/`priceProfiles`/`lastClose`/`spikeMultiplier`/`priceProvenance` and exposes `closeHistory` only through a bounded `days`/`limit` argument. See `tests/unit/price-forecast-marketer-farmer-v6.test.ts` ("PFM-13 bounded get_market_prices payload").

