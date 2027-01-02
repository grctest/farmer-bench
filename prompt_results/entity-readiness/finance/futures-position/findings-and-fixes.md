# Findings and fixes

Re-derived on 2026-12-29 from current source for
`prompts/plan-prompt/finance-05-futures-position.md`.

Evidence class: `source-verified` for every finding. No fixed-seed dispatcher
probe was run (no operator authorization). Historical probe artifacts were used
only to suggest probes, not to establish current status.

Prior audit IDs FUT-01 (floor uplift in the readout) and FUT-02 (cross-year
expiry in `namedDeadlines`) are resolved and not re-reported. FUT-03 (underscore
constants are aliases) is an acknowledged caveat, not an open finding.

## Severity summary

| Id | Severity | Finding |
|---|---|---|
| FUT-04 | **High** | `deposit_futures_margin` returns unregistered `INVALID_DEPOSIT`, which the dispatcher converts to `HARNESS_ERROR` |
| FUT-05 | Medium | `get_futures_curve` schema rejects the handler's `crop` and `deliveryDays` arguments and declares an unused `days` |
| FUT-06 | Medium | A position that recovers above maintenance keeps its stale margin-call deadline |
| FUT-07 | Medium | The margin-call cure window is truncated across the crop-year boundary |
| FUT-08 | Medium | The default observation prunes `sales.marketPositions`, hiding an active margin call |
| FUT-09 | Medium | A forced futures liquidation records no reputation/default consequence |
| FUT-10 | Medium | Open futures margin is excluded from covenant current assets / working capital |
| FUT-11 | Low | Expiry and forced liquidation omit the close-side exchange fee |
| FUT-12 | Low | Declared `priceCentsPerBu` is silently ignored on `buy_futures` |
| FUT-13 | Low | `get_futures_positions` always advertises `close_position`, even on an empty book |
| FUT-14 | Low | The observation's per-position `enablingTool` is `buy_futures` for an open position |
| FUT-15 | Low | `buy_futures` defaults `deliveryDay` to today, expiring the same Night |
| FUT-16 | Low | Uncovered futures loss sits in `accounts_payable` with no payable-wall row or repayment path |
| FUT-17 | Low | `buy_futures` declares the `crop_id` alias but only reads `crop` |
| FUT-18 | Low | `quantityBu` accepts fractional bushels (no integer check) |
| FUT-19 | Low | Stale `FuturesPosition` docstring says 4% maintenance |
| FUT-20 | Low | `nightlyPositionMarks` has only test callers |

---

## FUT-04 — `INVALID_DEPOSIT` is unregistered, so a normal cure rejection becomes a harness fault

**Severity: High. Evidence: source-verified.**

`src/farmbench/engine/market-system.ts#depositFuturesMargin` returns
`{ ok: false, code: 'INVALID_DEPOSIT' }` for a non-safe-integer, non-positive or
over-cash deposit. `src/farmbench/tools/registry/markets.ts#deposit_futures_margin`
passes that code straight through as the handler result. `INVALID_DEPOSIT` is
not in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`. In
`src/farmbench/runner/dispatcher.ts#invokeToolCore`, the check
`if (!isKnownToolCode(result.code))` records a harness fault and returns
`HARNESS_ERROR` with `harness: true`. `src/farmbench/providers/session.ts` then
ends the day with `('agent_failure', 'harness_error')`, making the attempt
non-rankable.

This is the cure tool: an agent that tries to deposit a stale amount (for
example the pre-mark shortfall after the price moved again) gets a harness
failure rather than a specific rejection and a chance to retry.

**Fix:** register `INVALID_DEPOSIT` in
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (and, if it should be
stormed as a domain rejection rather than an error, in
`#DOMAIN_REJECTION_CODES`), or change `depositFuturesMargin` to return the
existing registered `INVALID_AMOUNT`. Add the literal to the result-code
parity test in `tests/unit/tool-result-codes.test.ts` (or the equivalent
registered-code sweep).

**Positive regression:** call `deposit_futures_margin` with an amount greater
than cash; assert `code === 'INVALID_DEPOSIT'` (or `INVALID_AMOUNT`), `status
=== 'rejected'`, `harness !== true`, and state unchanged.
**Negative regression:** assert every literal returned by
`depositFuturesMargin` is accepted by `isKnownToolCode`, so an unregistered
code fails the build rather than becoming a harness fault at runtime.

---

## FUT-05 — `get_futures_curve` rejects its own handler arguments

**Severity: Medium. Evidence: source-verified.**

`src/farmbench/tools/registry/quotes.ts#getFuturesCurve` reads
`stringArgAny(input, 'cropId', 'crop')` and `input['deliveryDays']`. The tool has
no hand-written schema, so its provider schema is derived by
`src/farmbench/tools/registry.ts#fallbackInputSchema` →
`#readToolArgKeys`, which keeps only identity-style keys named in the
description plus `READ_ARG_ALLOWLIST`. `cropId`/`crop_id` survive (base word
`crop`), but `crop` itself matches none of the kept predicates and
`deliveryDays` is not allow-listed; the unused allow-listed `days` is kept
instead. Validation uses `aliasExpandedSchema` with
`additionalProperties: false`, so `{ crop: 'corn' }` and
`{ deliveryDays: [...] }` are `VALIDATION_ERROR`s while `{ cropId: 'corn' }`
succeeds.

**Fix:** add a hand-written `inputSchema` to `getFuturesCurve` in
`src/farmbench/tools/registry/quotes.ts` declaring `crop`, `cropId`, `crop_id`
(enum of bushel crops) and `deliveryDays` (array of integers 1..365), or add
`crop` and `deliveryDays` to the read-tool surface rules in
`src/farmbench/tools/registry.ts#readToolArgKeys` with a matching entry in
`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`.

**Positive regression:** `get_futures_curve({ crop: 'corn', deliveryDays:
[60, 120] })` returns `OK` with two rows and both `quoteCents` equal
`futuresMarkPriceCents`.
**Negative regression:** `get_futures_curve({ crop: 'floral_flower' })` returns
`NON_BUSHEL_LOT`, and an undeclared key is rejected with `VALIDATION_ERROR`.

---

## FUT-06 — Stale margin-call deadline after a position recovers

**Severity: Medium. Evidence: source-verified (and observed historically).**

`src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` returns early
via `if (equity >= floor) continue` without removing
`marginCallDeadlineDay`/`marginCallYearIndex`. `depositFuturesMargin` correctly
clears those fields when a deposit cures the call, but a market recovery does
not. A position that recovers and later dips on or after the original deadline
is liquidated immediately on the next Night with no fresh call or cure window.

**Fix:** in `enforceFuturesMaintenance`, when `equity >= floor` and a call
field is present, rebuild the position without `marginCallDeadlineDay` and
`marginCallYearIndex` (the same destructuring `depositFuturesMargin` uses) and
store it in `next.market.positions`.

**Positive regression:** open a position, drive the mark so equity < floor at
Night (call set), then restore the mark so equity >= floor at the next Night;
assert the persisted position has no `marginCallDeadlineDay`/`marginCallYearIndex`
and `marginCallRisk` is false in the observation.
**Negative regression:** after recovery, drive the mark below the floor again
after the old deadline; assert the position is not liquidated and a new
`MARGIN_CALL` notice with a fresh deadline is raised.

---

## FUT-07 — Margin-call cure window truncated at the crop-year boundary

**Severity: Medium. Evidence: source-verified.**

`enforceFuturesMaintenance` computes
`overdue = position.marginCallDeadlineDay !== undefined &&
(clock.yearIndex !== position.marginCallYearIndex ||
 clock.day >= position.marginCallDeadlineDay)`.
A call raised on day 364 gets `marginCallDeadlineDay = 367` (the invariant
permits up to 368), but at `yearIndex 1, day 1` the year comparison is already
true, so the position is liquidated one day after the call instead of after the
three-night cure window.

**Fix:** compare absolute ordinals in `enforceFuturesMaintenance`:
`clock.yearIndex * 365 + clock.day >= position.marginCallYearIndex * 365 + position.marginCallDeadlineDay`
(treating an absent `marginCallYearIndex` as the current year), the same
convention `observe-alerts.ts#namedDeadlines` uses.

**Positive regression:** raise a call on year 0 day 364; assert the stored
deadline is 367, the position survives the year boundary, and it liquidates on
year 1 day 3 (`(1*365+3) >= (0*365+367)`).
**Negative regression:** a call on year 0 day 360 with deadline 363 liquidates
at year 0 day 363 (not later).

---

## FUT-08 — Default observation prunes `sales.marketPositions`

**Severity: Medium. Evidence: source-verified.**

`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` builds
`slices.marketPositions`; `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`
budgets the sales view to 900 characters and deletes keys in
`SALES_SLICE_PRUNE_ORDER`, which includes `marketPositions`. `marketPositions`
is not in `SALES_SLICE_FLOOR`. Any busy sales view therefore drops the only
default-observation disclosure of `marginCallRisk`, `marginCallAmountCents` and
`marginCallDaysLeft`, even while a position is under a call.

**Fix:** add `'marketPositions'` to `SALES_SLICE_FLOOR` in
`src/farmbench/engine/observe-views-slices.ts`, and/or promote a compact
futures-risk summary (id, margin, unrealized, floor, `marginCallRisk`,
`marginCallDaysLeft`) to a non-budgeted field of `Observation` in
`src/farmbench/engine/observe.ts`. Never prune `marketPositions` while any row
has `marginCallRisk: true`.

**Positive regression:** populate sales slices past the 900-character budget
with one futures position under a call; assert `buildObservation` still exposes
that position with `marginCallRisk: true` and `marginCallDaysLeft`.
**Negative regression:** with no open positions, the observation does not carry
an empty `marketPositions` object (or the floor stays within budget).

---

## FUT-09 — Forced futures liquidation is not remembered as a default

**Severity: Medium. Evidence: source-verified.**

`src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` writes a
`MARGIN_LIQUIDATION` notice, a ledger posting and (if uncovered) an
`accounts_payable` credit, but never calls
`src/farmbench/engine/reputation.ts#recordDefaultReputation` or
`#adjustReputation`. The only standing input to the instrument is
`futuresMaintenanceFloorCents`, and it reads `COUNTERPARTY.processor`, which a
futures default does not change. So a default has no reputation consequence in
any later year.

**Fix:** in `enforceFuturesMaintenance` (forced-liquidation branch, after
`postLedgerEntry`), call `recordDefaultReputation(next, COUNTERPARTY.processor,
Math.max(0, -unrealized))` (or introduce a dedicated `broker` key in
`reputation.ts#COUNTERPARTY` and seed it through
`createReputationState`/`Object.values(COUNTERPARTY)`). Preserve the existing
`accounts_payable` and notice behavior. If a broker key is added, change
`futuresMaintenanceFloorCents` to read it.

**Positive regression:** liquidate a position at a loss; assert
`state.reputation` records a lower score for the futures counterparty and the
next day's `futuresMaintenanceFloorCents` uses the saved score.
**Negative regression:** a voluntarily closed position with a gain does not
lower the score.

---

## FUT-10 — Open margin is excluded from covenant current assets

**Severity: Medium. Evidence: source-verified.**

`src/farmbench/engine/lender.ts#covenantInputsFromState` builds
`currentAssetsCents` from `cash`, `receivables`, `inventory`,
`prepaid_expenses` and `prepaid_taxes`. The `margin` ledger account (an asset in
`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`) is omitted. Posting an 8%
margin therefore reduces `workingCapitalCents` and `currentAssetsCents` (and
hence `currentRatio`) by the margin amount, even though the margin is a
recoverable asset and is counted in `scoring.ts#computeNav`. A hedge can produce
a spurious day-306 covenant breach.

**Fix:** add `accountBalanceCents(state.ledger, 'margin')` to
`currentAssetsCents` in `lender.ts#covenantInputsFromState` (or add only the
unencumbered portion if a future pledge seam is added). Keep `debtCents`
unchanged because margin is an asset, not debt.

**Positive regression:** open a position with 8% margin, deposit only cash into
margin, and assert `covenantInputsFromState(...).workingCapitalCents` is
unchanged from the pre-hedge state.
**Negative regression:** an uncovered liquidation shortfall (which is in
`accounts_payable`) still reduces working capital.

---

## FUT-11 — Expiry and forced liquidation omit the close-side exchange fee

**Severity: Low. Evidence: source-verified.**

`src/farmbench/tools/registry/markets.ts#close_position` and
`advanced-systems.ts#rollFuturesTool` call `postExchangeFee` on the close leg.
`src/farmbench/engine/market-system.ts#settleExpiredFutures` and
`#enforceFuturesMaintenance` settle with `futuresSettlementEntries` only. The
published per-side fee (`lat.md/events-markets.md#Contracts and futures`) is
therefore charged on open, manual close and roll, but not on auto-settlement.

**Fix:** after the settlement posting in `settleExpiredFutures` and in the
forced-liquidation branch of `enforceFuturesMaintenance`, call
`postExchangeFee(ledger, clock, memo, 'futures-exchange-fee:<id>:expiry' |
':liquidate', Math.round(markCents * position.quantityBu))` and thread the
returned ledger/cash through the state update.

**Positive regression:** open then let expire; assert the ledger has one open
fee and one expiry fee with stable once keys, and cash reflects both.
**Negative regression:** replaying the same expiry Night does not add a second
fee.

---

## FUT-12 — Declared `priceCentsPerBu` is silently ignored on `buy_futures`

**Severity: Low. Evidence: source-verified.**

The generated `buy_futures` schema keeps `priceCentsPerBu` (it is in
`COMMON_TOOL_ARG_KEYS` and the description contains "price"). The handler never
reads it, and it is not in `REJECTED_PRICE_ARG_KEYS` or
`ECHOED_SOURCE_ARG_KEYS`, so `unsupportedToolArgs` does not flag it and the
result does not echo `ignoredArgs`. This violates the ignored-argument policy
(`lat.md/tool-domains.md`), even though the engine quote still governs.

**Fix:** add `priceCentsPerBu` to
`src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (which flows into
`REJECTED_PRICE_ARG_KEYS`/`ECHOED_SOURCE_ARG_KEYS`) or remove it from the
`buy_futures` surface via `src/farmbench/tools/input-schema-fallbacks.ts`.

**Positive regression:** `buy_futures` with `priceCentsPerBu: 1` returns `OK`
with `ignoredArgs` containing `priceCentsPerBu` and `entryPriceCents` equal to
`futuresQuoteCents`.
**Negative regression:** the schema no longer advertises any price argument
that cannot affect the engine quote.

---

## FUT-13 — `get_futures_positions` advertises `close_position` on an empty book

**Severity: Low. Evidence: source-verified.**

`src/farmbench/tools/registry/quotes.ts#getFuturesPositions` returns
`enablingTool: 'close_position'` unconditionally. With no open positions there
is nothing to close; with a margin call the relevant tool is
`deposit_futures_margin`.

**Fix:** compute `enablingTool` from the rows: `rows.length === 0 ? 'buy_futures'
: rows.some(r => r.marginCallDeadlineDay !== undefined || r.marginCallRisk)
? 'deposit_futures_margin' : 'close_position'`.

**Positive regression:** empty book → `enablingTool: 'buy_futures'`; open
position under a call → `enablingTool: 'deposit_futures_margin'`.
**Negative regression:** one healthy open position → `enablingTool:
'close_position'`.

---

## FUT-14 — Observation per-position `enablingTool` is `buy_futures`

**Severity: Low. Evidence: source-verified.**

In `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, each
futures row ends `enablingTool: 'buy_futures'`. This is wrong for an existing
position (the next action is a close, a cure, or a read) and contradicts the
row's own `marginCallRisk`/`marginCallAmountCents` fields.

**Fix:** set `enablingTool` per row:
`marginCallRisk ? 'deposit_futures_margin' : 'close_position'` (or add
`get_futures_positions` as the read hint when no immediate action is due).

**Positive regression:** a row with `marginCallRisk: true` carries
`enablingTool: 'deposit_futures_margin'`; a healthy row carries
`close_position`.
**Negative regression:** the observation's enabling tool always resolves in
`validateRegisteredToolReference`.

---

## FUT-15 — `deliveryDay` defaults to today

**Severity: Low. Evidence: source-verified.**

`src/farmbench/tools/registry/markets.ts#buy_futures` uses
`numberArg(input, 'deliveryDay', state.clock.day)` twice (for the quote and for
the stored expiry). An agent omitting `deliveryDay` opens a contract that
expires that same Night. The description does not warn of this.

**Fix:** require `deliveryDay` (add `[['deliveryDay']]` to
`REQUIRED_TOOL_ARGS` in `registry.ts`) or default to a far-dated day (for
example `state.clock.day + 90`, clamped) and say so in the description and
success payload.

**Positive regression:** omitting `deliveryDay` returns a documented default
expiry rather than `clock.day`.
**Negative regression:** an explicit `deliveryDay` still wins and is validated
1..365.

---

## FUT-16 — Uncovered loss has no payable-wall row or repayment path

**Severity: Low. Evidence: source-verified.**

`futuresSettlementEntries` credits `accounts_payable` for a loss beyond posted
margin. `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
does not read `accounts_payable`, and no public tool debits that balance, so the
liability is visible only in the ledger/NAV and cannot be actively settled.

**Fix:** add an `outstanding accounts payable` item to
`upcomingObligationItems` with an enabling tool (e.g. `pay_operating_line` or a
new pay-payable action), and a handler that debits `accounts_payable` / credits
`cash` when cash allows.

**Positive regression:** after an uncovered liquidation, `get_upcoming_obligations`
lists the payable and the named tool pays it down.
**Negative regression:** paying the payable twice does not double-debit cash.

---

## FUT-17 — `buy_futures` declares `crop_id` but only reads `crop`

**Severity: Low. Evidence: source-verified.**

`src/farmbench/tools/input-schema-fallbacks.json` records `crop` and `crop_id`
for `buy_futures`, so the generated schema advertises `crop_id`.
`normalizeToolArgKeys` maps `crop_id` to `cropId`, leaving the original.
`src/farmbench/tools/registry/markets.ts#buy_futures` reads only
`stringArg(input, 'crop')`, so a call using the advertised `crop_id` spelling
sees `crop === ''` → no quote → `INVALID_HEDGE`.

**Fix:** read `stringArgAny(input, 'crop', 'cropId')` in `buy_futures` (as
`get_futures_curve` already does), or remove `crop_id` from the recorded
`buy_futures` surface and add `crop` to `REQUIRED_TOOL_ARGS`.

**Positive regression:** `buy_futures({ crop_id: 'corn', qty: 100, side:
'short', deliveryDay: 120 })` opens at the engine quote.
**Negative regression:** an unknown crop returns `INVALID_HEDGE` without
posting.

---

## FUT-18 — `quantityBu` accepts fractional bushels

**Severity: Low. Evidence: source-verified.**

`buy_futures` checks `Number.isFinite(quantityBu) && quantityBu > 0` and
`assertFuturesPositions` checks finite positive. Nothing requires an integer
quantity, so e.g. `0.5` bu is accepted. The prompt's integer-quantity check
fails here; the ledger remains balanced because notional/P&L are rounded.

**Fix:** require `Number.isSafeInteger(quantityBu)` in `buy_futures` (or
document and bound a contract multiplier), and add the same check to
`assertFuturesPositions`.

**Positive regression:** `qty: 100.5` returns `VALIDATION_ERROR` or `INVALID_HEDGE`.
**Negative regression:** `qty: 100` still opens.

---

## FUT-19 — Stale docstring says 4% maintenance

**Severity: Low. Evidence: source-verified.**

`src/farmbench/engine/markets.ts#FuturesPosition` docstring says "8% initial,
4% maintenance with forced liquidation", while
`FUTURES_MAINTENANCE_MARGIN_RATE` is 0.06.

**Fix:** update the docstring to reference `FUTURES_INITIAL_MARGIN_RATE` and
`FUTURES_MAINTENANCE_MARGIN_RATE` values (8% and 6%).

**Positive regression:** docs test or lint asserting the docstring matches the
constant.
**Negative regression:** n/a (documentation).

---

## FUT-20 — `nightlyPositionMarks` has only test callers

**Severity: Low. Evidence: source-verified.**

`src/farmbench/engine/market-system.ts#nightlyPositionMarks` (and the
`futuresPositionMarks`/`optionPositionMarks` it composes) is named in
`lat.md/finance.md` as the nightly report but is referenced only by
`tests/unit/engine/enh-lending-desk.test.ts`. No engine, observation or tool
path calls it; the same data is recomputed separately in
`get_futures_positions` and `observe-views.ts`.

**Fix:** feed `nightlyPositionMarks` into a non-budgeted observation/finance
read (after FUT-08), or remove it from docs/exports so a published helper is
not dead.

**Positive regression:** a production caller returns the same marks as
`get_futures_positions`.
**Negative regression:** deleting the export breaks no runtime path.

---

## Cross-reference

- Stage documents carry the per-stage evidence matrices and traces.
- The full method and the list of non-run checks is in
  [verification.md](verification.md).

## Implementation status

Re-verified against current source and implemented on 2027-01-02. Every finding
above is **Implemented and verified**. Regression coverage lives in
`tests/unit/entity-readiness/futures-position-readiness.test.ts` (14 passing
tests) with the earlier coverage in
`tests/unit/engine/sales-readiness-futures-margin.test.ts` (9 passing tests).

| Id | Severity | Status | Files / symbols changed | Test evidence |
|---|---|---|---|---|
| FUT-04 | **High** | Implemented and verified | `src/farmbench/tools/tool-codes.ts` — registered `INVALID_DEPOSIT` in `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` | `FUT-04 INVALID_DEPOSIT is a registered domain rejection`: over-cash deposit returns `INVALID_DEPOSIT`, `status: 'rejected'`, `harness !== true`, state unchanged |
| FUT-05 | Medium | Implemented and verified | Already fixed in tree: `src/farmbench/tools/registry.ts` keeps `crop` via `READ_ARG_ALLOWLIST` and `deliveryDays` via `PER_TOOL_READ_ARG_EXTRA_KEYS` | `FUT-05 get_futures_curve accepts (crop, deliveryDays)`: returns two rows, `cut_flowers` → `NON_BUSHEL_LOT`, unknown key → `VALIDATION_ERROR` |
| FUT-06 | Medium | Implemented and verified | Already fixed in tree: `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` clears `marginCallDeadlineDay`/`marginCallYearIndex` when equity ≥ floor | `sales-readiness-futures-margin.test.ts` F-01 |
| FUT-07 | Medium | Implemented and verified | Already fixed in tree: absolute ordinal comparison in `enforceFuturesMaintenance` | `sales-readiness-futures-margin.test.ts` F-02 |
| FUT-08 | Medium | Implemented and verified | Already fixed in tree: `'marketPositions'` added to `SALES_SLICE_FLOOR` in `src/farmbench/engine/observe-views-slices.ts` | `FUT-08 margin positions survive the sales-slice budget` |
| FUT-09 | Medium | Implemented and verified | `src/farmbench/engine/market-system.ts#line` forced-liquidation branch now calls `recordDefaultReputation(next, COUNTERPARTY.processor, Math.max(0, -unrealized), 'futures position liquidated below maintenance')` | `FUT-09 forced liquidation records a broker default` (score drops; voluntary close does not) |
| FUT-10 | Medium | Implemented and verified | `src/farmbench/engine/lender.ts#covenantInputsFromState` adds `accountBalanceCents(state.ledger, 'margin')` to `currentAssetsCents` | `FUT-10 margin stays in covenant current assets` (working capital only drops by the exchange fee; payable still bites) |
| FUT-11 | Low | Implemented and verified | Already fixed in tree: `postExchangeFee` on expiry and forced liquidation in `market-system.ts` | `sales-readiness-futures-margin.test.ts` F-05 |
| FUT-12 | Low | Implemented and verified | `priceCentsPerBu` is in `IGNORED_SALE_PRICE_ARGS`; `buy_futures` echoes `ignoredArgs` | `FUT-12 declared price arguments are echoed as ignored` |
| FUT-13 | Low | Implemented and verified | Already fixed in tree: `get_futures_positions` computes `enablingTool` from rows | `FUT-13 get_futures_positions enabling tool` |
| FUT-14 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` sets per-row `enablingTool` (`deposit_futures_margin` under a call, else `close_position`) | `FUT-14 observation row names the live action` |
| FUT-15 | Low | Implemented and verified | Already fixed in tree: `buy_futures` defaults `deliveryDay` to 90 days ahead, clamped to the crop year | `sales-readiness-futures-margin.test.ts` F-09 |
| FUT-16 | Low | Implemented and verified | Already fixed in tree: `obligations-night.ts#upcomingObligationItems` exposes `accounts_payable` with `pay_accounts_payable` | `sales-readiness-futures-margin.test.ts` F-10 |
| FUT-17 | Low | Implemented and verified | `src/farmbench/tools/registry/markets.ts#buy_futures` reads `stringArgAny(input, 'crop', 'cropId')` | `FUT-17 buy_futures accepts the advertised crop_id alias` |
| FUT-18 | Low | Implemented and verified | `buy_futures` rejects non-integer `quantityBu` (`Number.isSafeInteger`); `src/farmbench/engine/state/invariants.ts#assertFuturesPositions` requires an integer | `FUT-18 fractional bushels are rejected` |
| FUT-19 | Low | Implemented and verified | Already fixed in tree: `FuturesPosition` docstring and `buy_futures` description say 8% initial / 6% maintenance | `sales-readiness-futures-margin.test.ts` F-11 |
| FUT-20 | Low | Implemented and verified | Already fixed in tree: `get_futures_positions` consumes `nightlyPositionMarks` | `FUT-20 nightlyPositionMarks feeds get_futures_positions` |

### Intentional behavior changes

- `deposit_futures_margin` now returns the registered domain rejection
  `INVALID_DEPOSIT` instead of being converted to `HARNESS_ERROR`.
- Forced futures liquidation now records a broker default in
  `state.reputation` and lowers the futures counterparty score, so later
  maintenance floors widen.
- Covenant current assets now include the `margin` asset account.
- The observation's per-row futures `enablingTool` now reflects an active
  margin call (`deposit_futures_margin`) instead of always `close_position`.
- `buy_futures` accepts the advertised `crop_id` alias, and rejects fractional
  bushel quantities.

### Notes

- `tests/unit/tools/result-code-inventory.test.ts` still fails on 33 literals
  emitted by unrelated domains from parallel work (for example
  `AUCTION_SOLD`, `SHEAR_DUE`); `INVALID_DEPOSIT` is registered and not in the
  missing list.
