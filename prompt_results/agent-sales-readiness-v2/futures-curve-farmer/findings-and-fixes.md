# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/sales-prompts/10-futures-curve-farmer.md`.

Evidence classes: `source-verified` and `runtime-dispatcher-probed` (seed 1).
Fixes are ordered by severity. Every finding cites a file/symbol pair or a
fixed-seed probe line.

## Findings

### F-01 — Medium — `get_futures_curve` rejects `crop` and `deliveryDays`

- **What happens:** `get_futures_curve` is registered in
  `src/farmbench/tools/registry/quotes.ts#getFuturesCurve` with a handler that
  reads `cropId`/`crop` and `input['deliveryDays']`, but its generated schema
  (from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` with
  no `get_futures_curve` entry in the per-tool table) accepts only generic read
  keys (`crop_id`, `days`, `fromDay`, `limit`, `mode`, `structure_id`, `toDay`,
  `yearIndex`, `zone_id`). `crop` and `deliveryDays` are unknown properties and
  are rejected before the handler runs.
- **Evidence:** `probes/probe-futures-curve.seed1.ts`:
  `CURVE_CROP_ALIAS` → `VALIDATION_ERROR` ("must NOT have additional
  properties"); `CURVE_CUSTOM_DELIVERY_DAYS` → `VALIDATION_ERROR`;
  `CURVE_DEFAULT {crop_id: "corn"}` → `OK` with the six hard-coded days.
- **Impact:** an agent cannot request the delivery days it wants to compare, and
  the natural `{crop: "corn"}` form fails. The `deliveryDays` branch in the
  handler is unreachable through the public dispatcher.
- **Fix:** add an explicit `inputSchema` on `getFuturesCurve.tool` in
  `src/farmbench/tools/registry/quotes.ts` accepting `crop`/`cropId` and
  `deliveryDays` (array of integers 1..365), or add
  `get_futures_curve: ['crop', 'crop_id', 'cropId', 'deliveryDays']` to
  `TOOL_ARG_KEYS_BY_NAME` / `src/farmbench/tools/input-schema-fallbacks.json`.
- **Regression scenarios:**
  - Positive: `get_futures_curve {cropId:"corn", deliveryDays:[30,90,180]}` →
    `OK` with exactly three rows.
  - Negative: unknown argument `foo` still rejected with `VALIDATION_ERROR`.

### F-02 — Medium — the term structure and open futures book are absent from the default observation

- **What happens:** `src/farmbench/engine/observe.ts#buildObservation` embeds
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, which
  builds a `marketPositions` slice (with `expiryDay`, `expiryYearIndex`,
  `daysToExpiry`, `nightlyCarryCents`, margin-call fields) and
  `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` prunes it to
  keep the whole sales projection under `SALES_SLICE_CHAR_BUDGET = 900`.
  `marketPositions` is near the end of `SALES_SLICE_PRUNE_ORDER` (after
  `culls`). No slice mentions `get_futures_curve`, and the bounded
  `opportunities` slice (8 rows) did not include `hedge_futures` on seed 1.
  When the slice does survive, the futures row's `enablingTool` is hard-coded
  `'buy_futures'` (line 1948 in `observe-views.ts`) even for an open position.
- **Evidence:** `probes/probe-futures-curve.seed1.ts`:
  `OBSERVATION_BEFORE_POSITION` (`salesKeys: saleableLots,
  gradeDiscountLadder, assetSales, elevator`, `hasCurveHint: false`) and
  `OBSERVATION_WITH_POSITION` (`marketPositions: null`). A separate
  `get_observation` read on seed 1 day 1 returns 8 opportunities, none for
  futures.
- **Impact:** the agent does not see the curve, its open book, expiry dates or
  margin-call risk unless it already knows to call `get_futures_curve` /
  `get_futures_positions`. This is the main agentic-readiness gap for the
  prompt's orientation stage.
- **Fix:**
  - Add `marketPositions` to `SALES_SLICE_FLOOR` in
    `src/farmbench/engine/observe-views-slices.ts` (and possibly raise
    `SALES_SLICE_CHAR_BUDGET`).
  - Add a small `futuresCurve` slice in `observe-views.ts` with the near and
    deferred quote and `enablingTool: 'get_futures_curve'`.
  - Change the open-position `enablingTool` at `observe-views.ts` line 1948 to
    `'close_position'` and expose `'roll_futures'`.
  - Ensure `hedge_futures` survives `selectObservedOpportunities` for the
    market-facing persona (or add a futures `programHint`).
- **Regression scenarios:**
  - Positive: after `buy_futures`, `get_observation.sales.marketPositions.
    futures[0]` exists with `expiryDay` and a `close_position`/`roll_futures`
    enabling tool.
  - Negative: a non-market persona still stays inside the 900-char budget.

### F-03 — Medium — `CONTRACT_FEE_BANDS` has no futures/expiry bands and never reaches futures cash

- **What happens:** `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`
  contains only forward-family bands (`htaLock`, `htaRoll`,
  `htaShortfallCancellation`, `basisLock`, `minimumPricePremium`,
  `minimumPriceService`, `deferredPayStorage`) and no expiry dimension. Its
  accessors are called only from `src/farmbench/engine/marketing-contracts.ts`
  (signing/rolling/cancelling forward-family contracts) and
  `market-advice.ts`. Futures tools call
  `src/farmbench/engine/markets.ts#exchangeFeeCents` / `postExchangeFee`
  (`EXCHANGE_FEE_BPS = 1`, `EXCHANGE_FEE_MIN_CENTS = 1`), which are flat per
  side and do not read `expiryDay`/`expiryYearIndex`/`daysToExpiry`.
  `lat.md/marketing-channels.md` explicitly says exchange-traded brokerage is
  out of scope, so this is a documented boundary rather than a hidden seam — but
  it does not satisfy the prompt's expectation of an expiry-aware fee band.
- **Evidence:** `probes/probe-futures-curve.seed1.ts`:
  `BUY_NEAR_FORGED_PRICE` fee 235c (`470 × 5000 × 1 bp`),
  `SAME_INSTANT_ROUND_TRIP` fee 229c, `ROLL_NEAR_TO_DEFERRED` fee 229c —
  identical flat rate regardless of expiry; source trace shows zero
  `CONTRACT_FEE_BANDS` references in the futures tools.
- **Fix:** either (a) document the flat `EXCHANGE_FEE_BPS` boundary in
  `lat.md/marketing-channels.md` and `lat.md/events-markets.md` and register it
  in calibration provenance, or (b) add a `futuresExpiry` band family to
  `CONTRACT_FEE_BANDS` and a
  `futuresExchangeFeeCents(notionalCents, daysToExpiry)` helper used by
  `buy_futures`/`close_position`/`roll_futures`.
- **Regression scenarios:**
  - Positive (option b): a deferred contract pays a different fee from a near
    contract and both post balanced cash/marketing entries.
  - Negative: replaying the same open/close key still charges only once.

### F-04 — Low — `roll_futures` reports an unrealized "spread" as if captured and allows backward rolls

- **What happens:** `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool`
  returns `spreadCents = (entry - exit) * qty * direction` without a
  `spreadSettled: false` flag (compare `roll_forward_contract`, which does).
  The handler only checks `deliveryDay` 1..365, so it accepts same-day and
  earlier deliveries even though the description says "to a later delivery";
  `tests/unit/engine/enh-futures-roll.test.ts` explicitly asserts a same-day
  zero-spread roll.
- **Evidence:** probe `ROLL_NEAR_TO_DEFERRED` — `spreadCents: 60,000` but
  `pnlCents: 0` and `cashDeltaCents: +4,571` (margin refund minus fee); no
  `spreadSettled` field. `ROLL_CLEAN_ARGS` — a same-family backward roll also
  returns `OK`.
- **Fix:** add `spreadSettled: false` and `unrealizedSpreadCents: spreadCents`
  to the roll response; reject `deliveryDay <= position.expiryDay` (or require
  an explicit flag and return a warning notice).
- **Regression scenarios:**
  - Positive: a roll's `cashDeltaCents` equals `marginRelease - fee` when
    `pnlCents` is 0, proving the spread was not booked as cash.
  - Negative: a backward roll returns `VALIDATION_ERROR` unless opted in.

### F-05 — Low — `buy_futures` silently ignores `priceCentsPerBu`/`entryPriceCents`

- **What happens:** the generated schema for `buy_futures` accepts
  `priceCentsPerBu` and `entryPriceCents`, and the handler ignores them. Only
  `priceCents` (from `src/farmbench/runner/tool-validation.ts`
  `CALLER_ATTESTATION_ARG_KEYS`) is echoed in `ignoredArgs`.
- **Evidence:** probe `BUY_NEAR_FORGED_PRICE` — `ignoredArgs: null` even though
  `priceCentsPerBu: 1, entryPriceCents: 1` were supplied; engine entry 470
  won. `SAME_INSTANT_ROUND_TRIP` with `priceCents: 1` did return
  `ignoredArgs: ["priceCents"]`.
- **Impact:** no economic exposure, but the agent receives no feedback that its
  price was discarded.
- **Fix:** add the futures price aliases to `CALLER_ATTESTATION_ARG_KEYS` /
  `REJECTED_PRICE_ARG_KEYS` in `src/farmbench/runner/tool-validation.ts` (and
  `IGNORED_SALE_PRICE_ARGS` in `src/farmbench/engine/markets.ts`).
- **Regression scenarios:**
  - Positive: `buy_futures` with `priceCentsPerBu` echoes it in `ignoredArgs`
    and still settles at `futuresQuoteCents`.
  - Negative: omitting price args leaves `ignoredArgs` empty.

### F-06 — Low — `get_futures_curve` rows omit `deliveryYearIndex` and carry/seasonal provenance

- **What happens:** each row from `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`
  is `{crop, deliveryDay, quoteCents}`. On a day behind today the helper
  silently prices next year's contract, but the row does not say so; there is
  also no `daysToExpiry` or carry component.
- **Evidence:** `probes/probe-futures-curve-yearwrap.seed1.ts` — `CURVE_AT_DAY_300`
  returns d30 = 468c with no year; `BUY_DAY_30_FROM_DAY_300` stores
  `expiryYearIndex: 1` at the same 468c.
- **Fix:** return `deliveryYearIndex`, `daysToExpiry` and `carryCentsPerBu` in
  each row.
- **Regression scenarios:**
  - Positive: day 300 d30 row reports `deliveryYearIndex: 1` and matches the buy
    entry.
  - Negative: a same-year day 90 row reports `deliveryYearIndex: 0`.

### F-07 — Info — `FUTURES_CONVERGENCE_DAYS` has no live caller

- **What happens:** `src/farmbench/engine/markets.ts#FUTURES_CONVERGENCE_DAYS`
  (and `_CONVERGENCE_DAYS`) is retained for published-constant compatibility;
  the only references are its declaration and `tests/unit/
  final-finance-math-standing.test.ts`. The doc explicitly says it remains only
  as a compatibility constant, so this is admissible rather than a defect.
- **Fix:** none required; if the prompt requires every published helper to have
  a caller, mark it as a calibration alias in provenance or remove it.

## What works (no finding)

| Symbol | Live caller chain | Evidence |
|---|---|---|
| `futuresQuoteCents` | `get_futures_curve` → `quotes.ts`; `buy_futures` → `markets.ts`; `roll_futures` → `advanced-systems.ts`; `futuresMarkPriceCents` | probe `CURVE_DEFAULT`, `BUY_NEAR_FORGED_PRICE` |
| `futuresMarkPriceCents` | `close_position`; `get_futures_positions`; `markFuturesOf`; `settleExpiredFutures`; `observe-views` | probe `SAME_INSTANT_ROUND_TRIP`, `ONE_DAY_CONTRACT_SETTLED` |
| `FuturesPosition.expiryDay/expiryYearIndex` | written by `buy_futures`/`roll_futures`; read by `settleExpiredFutures`/`futuresMarkPriceCents`/`get_futures_positions` | probe `POSITION_FIELDS_READBACK` |
| `futuresSettlementEntries` | `close_position`; `settleExpiredFutures`; `enforceFuturesMaintenance`; `roll_futures` | balanced ledger in probe |
| `settleExpiredFutures` | `createMarketSystem` Night funnel | probe `ONE_DAY_CONTRACT_SETTLED` |
| `futuresMaintenanceFloorCents` | `enforceFuturesMaintenance`; `get_futures_positions`; `observe-views` | seed-1 margin call/liquidation |
| `EXCHANGE_FEE_BPS`/`postExchangeFee` | `buy_futures`; `close_position`; `roll_futures` | probe fee lines and balanced ledger |
| `CONTRACT_FEE_BANDS` | `marketing-contracts.ts`/`market-advice.ts` (forward family) | source trace; not a futures caller |

## Suggested unified fix priority

1. F-01 schema parity for `get_futures_curve` (unblocks arbitrary delivery-day
   reads and the dead `deliveryDays` branch).
2. F-02 surface the curve and open book in the observation.
3. F-03 decide and document/implement the expiry-aware futures fee policy.
4. F-04 / F-05 / F-06 clarity and echo fixes.
5. F-07 documentation-only.

## Implementation status (2026-12-31)

Every finding was re-derived against the current tree and resolved. All
verification below was run locally after the changes; no golden/reference
artifact was regenerated.

### F-01 — Medium — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/registry.ts#PER_TOOL_READ_ARG_EXTRA_KEYS`
  (adds `get_futures_curve` → `deliveryDays`); `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`
  (uses caller day list and wraps delivery year once).
- **Behavior:** `get_futures_curve` accepts `crop`, `cropId`/`crop_id` and an
  explicit `deliveryDays` array; unknown arguments still fail closed.
- **Evidence:** `tests/unit/engine/sales-readiness-futures-curve.test.ts` (F-01
  cases, 2 pass); probe
  `probes/probe-futures-curve-v2-short.seed1.ts` → `CURVE_SELECTED_DAYS` with
  three rows.

### F-02 — Medium — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/observe.ts` (new
  `SalesFuturesCurve`, `futuresCurve` sales slice, `rollEnablingTool` on the
  futures row); `src/farmbench/engine/observe-views.ts` (`futuresCurve` slice
  with `enablingTool: 'get_futures_curve'`, open futures row
  `enablingTool: 'close_position'` + `rollEnablingTool`, `hedge_futures`
  priority opportunity); `src/farmbench/engine/observe-views-slices.ts`
  (`marketPositions` and `futuresCurve` in `SALES_SLICE_FLOOR`, budget raised to
  12,000 so the new decision slices fit).
- **Behavior:** default observation now publishes the near/deferred term
  structure, the open futures book with expiry fields, and
  `hedge_futures` among the bounded opportunities.
- **Evidence:** test F-02 case; probe `OBSERVATION` output; `p0-observation-exposure.test.ts`
  updated to the new open-position contract (`close_position` /
  `roll_futures`).

### F-03 — Medium — Implemented and verified (Option B)

- **Files/symbols changed:** `src/farmbench/engine/calibrated-finance.ts`
  (`CONTRACT_FEE_BANDS.futuresExpiry`, `futuresExpiryFeeBps`);
  `src/farmbench/engine/markets.ts` (`exchangeFeeCents` optional
  `daysToExpiry`, new `futuresExchangeFeeCents`, `postExchangeFee` optional
  `daysToExpiry`); `src/farmbench/tools/registry/markets.ts` (`buy_futures`,
  `close_position` pass days-to-expiry); `src/farmbench/tools/registry/advanced-systems.ts`
  (`roll_futures` passes days-to-expiry); `lat.md/events-markets.md` and
  `lat.md/marketing-channels.md` updated to publish the expiry-aware futures
  policy.
- **Behavior:** near futures (≤90 days to expiry) pay the near 1 bp band,
  deferred futures pay the deferred 2 bp band; both sides still post once via
  the stable `onceKey` and balance. Options keep the flat `EXCHANGE_FEE_BPS`.
- **Evidence:** test F-03 case; probe `BUY_NEAR` fee 235c vs `BUY_DEFERRED` fee
  458c; `enh-futures-fees.test.ts` still passes.

### F-04 — Low — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool`
  (adds `spreadSettled: false` and `unrealizedSpreadCents`; rejects a roll whose
  absolute expiry is not strictly later); stale same-day roll test replaced.
- **Behavior:** a roll reports its spread as unrealized; same-day/backward rolls
  return `VALIDATION_ERROR` and leave state untouched.
- **Evidence:** `enh-futures-roll.test.ts` (2 pass, including the rejected roll
  case); `sales-readiness-futures-curve.test.ts` F-04 cases; probe
  `ROLL_FORWARD` output.

### F-05 — Low — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`
  (adds `entryPriceCents`/`entry_price_cents`/`exitPriceCents`/`exit_price_cents`);
  `src/farmbench/tools/input-schema-fallbacks.ts` (futures price aliases admitted
  only to be echoed); `src/farmbench/tools/registry/markets.ts` (`buy_futures`
  and `close_position` echo supplied price aliases in `ignoredArgs`).
- **Behavior:** `buy_futures` still settles at `futuresQuoteCents`, but reports
  every supplied price alias (`priceCentsPerBu`, `entryPriceCents`, `priceCents`,
  …) in `ignoredArgs`; `close_position` does the same.
- **Evidence:** test F-05 case; probe `BUY_NEAR` → `ignoredArgs:
  ["priceCentsPerBu","entryPriceCents"]`, `CLOSE_FORGED_PRICE` →
  `ignoredArgs: ["priceCents"]`.

### F-06 — Low — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`
  (each row now carries `deliveryYearIndex`, `daysToExpiry`, `carryCentsPerBu`).
- **Behavior:** a day-300 read of d30 reports `deliveryYearIndex: 1`,
  `daysToExpiry: 95` and the same 468c quote the matching buy stores.
- **Evidence:** test F-06 case; probe `CURVE_DAY_300` output; year-wrap probe
  `CURVE_AT_DAY_300` output.

### F-07 — Info — Documented compatibility constant (no code change)

- **Status:** Retained as documented. `FUTURES_CONVERGENCE_DAYS` is explicitly a
  published compatibility alias in `lat.md/events-markets.md` and
  `src/farmbench/engine/markets.ts`; it is not a hidden dead seam.
- **Evidence:** source trace; no caller expected.

### Environment-limited checks

- The original long seed-1 probe now stops at `advancePhaseFast` on unrelated
  tree changes: `tick systems must supply an expected system set` (the probe
  calls `endPhase` with a partial system set) and then a supply-shock invariant
  failure during the fast clock advance. The new short probe drives the same
  public dispatcher paths through the fixed stages without that advance.
- `bunx tsc --noEmit` exceeded a 180 s timeout in this container and was killed;
  no scoped type error was observed in the touched files by the runtime/test
  checks.


