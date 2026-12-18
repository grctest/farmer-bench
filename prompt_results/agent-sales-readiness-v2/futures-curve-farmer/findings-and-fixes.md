# Findings and fixes

Severity: **High** = blocks or mints value (or can fail a run); **Medium** =
reachable but wrong or unobservable; **Low** = provenance, evidence or
usability debt.

Evidence labels: **source-verified** = read in this checkout;
**committed-artifact** = committed reference artifact produced by a seed-1
dispatcher run; **runtime-probed** = executed here (none - the operator forbade
test/heavy runs for this audit). Every finding below cites a file/symbol pair
with its live-caller chain or a fixed-seed artifact.

## FC-01 (High) - Futures position ids are count-based, so a same-day close-and-reopen duplicates or recycles an id

- **Where:** `src/farmbench/tools/registry/markets.ts#buy_futures`
  (`FUT-${year}-${day}-${(market.positions?.length ?? 0) + 1}`);
  `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` (same
  formula for `newId`); `src/farmbench/engine/markets.ts#FuturesPosition`.
- **Chain:** `marketsToolEntries` -> `TOOL_REGISTRY` -> `dispatcher#invokeTool`
  -> `buy_futures.invoke`; `advancedSystemsToolEntries` -> ... ->
  `rollFuturesTool.invoke`.
- **Observed (source-verified):** with positions `[001, 002]`, closing `001`
  leaves one position, so the next open allocates `002` again - a duplicate id
  in canonical state. `close_position` and `deposit_futures_margin` resolve the
  first match by id, so the second position cannot be addressed. Exchange fees
  are once-keyed on that id (`futures-exchange-fee:${id}:open` / `:close` /
  `:roll` through `src/farmbench/engine/ledger.ts#postLedgerEntry`, which
  returns the ledger unchanged when a once-key already exists), so a recycled
  id skips its fee. `enforceFuturesMaintenance` emits
  `NOTICE-MARGIN-${position.id}` and
  `NOTICE-MARGIN-CALL-${position.id}-${year}-${day}` without uniquifying, so two
  positions sharing an id can produce duplicate notice ids - and
  `src/farmbench/engine/state/invariants.ts#assertUniqueIds` does check notices,
  so the Night close can throw.
- **Why no gate caught it:** `src/farmbench/engine/state/invariants.ts#assertMarket`
  validates prices, profiles, close history and contracts but never
  `market.positions`; `assertUniqueIds` has no market-position entry.
- **Fix:** persist a `futuresPositionSequence` high-water mark on `MarketState`
  (the pattern used by `workOrderIdSequence` and `apiaryColonyHighWater`) and
  allocate `FUT-<year>-<day>-<seq>` from it; add invariant checks for unique
  ids, `expiryDay` 1..365, non-negative `expiryYearIndex`, positive
  `quantityBu`/`entryPriceCents` and non-negative `marginCents`; add a seed-1
  regression that opens two, closes the first and reopens.

## FC-02 (Medium) - A margin call is never cleared by price recovery

- **Where:** `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance`
  (`if (equity >= floor) continue;` leaves `marginCallDeadlineDay` /
  `marginCallYearIndex` untouched); `#depositFuturesMargin` is the only clearer.
- **Chain:** `createMarketSystem` (Night) -> `settleExpiredFutures` ->
  `markFuturesToMarket` -> `enforceFuturesMaintenance` ->
  `futuresSettlementEntries` -> `postLedgerEntry`.
- **Observed:** once a call is stamped, a recovery above the floor does not
  remove it. A later dip on or after the original deadline sets `overdue` and
  the position is force-liquidated in that same Night pass, with no fresh
  three-day cure window and no new notice. A carry position that breathes with
  the curve is exactly the case that hits this.
- **Fix:** in the `equity >= floor` branch rebuild the position without
  `marginCallDeadlineDay`/`marginCallYearIndex` (optionally emit a
  `MARGIN_CALL_CLEARED` notice); add a call -> recover -> dip-after-deadline
  regression.

## FC-03 (Medium) - Open futures P&L is absent from NAV in both bases

- **Where:** `src/farmbench/engine/scoring.ts#computeNav`
  (`margin = futuresMarginAssetCents(state)`), `#NAV_BUCKET_BASES`
  (`margin: 'par'`), `#terminalSettlementPayout`
  (`cash: liquidation.cash + (liquidation.margin ?? 0)`);
  `src/farmbench/engine/market-system.ts#futuresMarginAssetCents`.
- **Observed:** `markFuturesToMarket` persists `unrealizedCents`, but scoring
  never reads it. A losing open position still contributes its full margin to
  holding and forced NAV (overstating both), while a winning one contributes
  nothing until it is closed. The curve is observable only through marks, not
  through the score.
- **Fix:** add a signed `futuresEquity` NAV bucket: holding =
  `sum(margin + unrealized)`; forced = `sum(max(0, margin + unrealized))` with
  the negative remainder as `accounts_payable`. Register it in
  `NAV_BUCKET_PRODUCERS`, carry it through the audit-bucket serialization and
  reconcile it against `futuresSettlementEntries`.

## FC-04 (Medium) - `roll_futures` reports an inverted "captured spread", charges one fee side, and accepts a non-later delivery

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool`.
- **Chain:** `advancedSystemsToolEntries` -> `TOOL_REGISTRY` ->
  `dispatcher#invokeTool` -> `rollFuturesTool.invoke` -> `futuresSettlementEntries`
  + `postExchangeFee`.
- **Observed:** `spreadCents = (entryPriceCents - exitPriceCents) * quantityBu * direction`.
  A long rolling into contango gets a **positive** number even though the new
  long starts with equivalent negative carry; a short gets a **negative**
  number even though selling the deferred at a higher price is favorable. The
  sign is inverted for both sides. Only one exchange fee posts
  (`futures-exchange-fee:${position.id}:roll`), while
  `lat.md/events-markets.md#Contracts and futures` says each traded side pays
  the fee - a roll is a close plus an open. `deliveryDay` may equal or precede
  the current expiry although the description says "to a later delivery".
- **Fix:** report `spreadCents = (exitPriceCents - entryPriceCents) * quantityBu * direction`
  (or rename it to an explicit entry cost), post two fees with distinct
  `:roll-close` / `:roll-open` once-keys (or document a one-side roll), and
  require a different, later delivery day.

## FC-05 (Low) - The only futures exploit probe never opens a position

- **Where:** `src/farmbench/validity/exploits.ts#EXPLOIT_BOT_SPECS`
  (`oracle_prober`: `step('buy_futures', () => ({ cropId: 'corn', contracts: 1 }))`);
  `src/farmbench/tools/registry/markets.ts#buy_futures` reads `crop` and
  `qty`/`quantityBu`, not `cropId`/`contracts`.
- **Observed:** `crop` resolves to `''`, `marketPrice` is 0, `futuresQuoteCents`
  returns 0 and the handler returns `INVALID_HEDGE`. The probe still counts as
  executed (the tool is non-read-only) and its margin rule holds trivially on a
  rejection, so the futures entry path has no adversarial probe at all.
- **Fix:** pass `{ crop: 'corn', qty: 1, deliveryDay: <future day> }` and assert
  a position exists after the step (or teach `buy_futures` the `cropId` alias,
  see FC-08).

## FC-06 (Low) - The curve is tool-only for agents and its rows omit the contract year

- **Where:** `src/farmbench/tools/registry/quotes.ts#getFuturesCurve` returns
  `{ crop, deliveryDay, quoteCents }`;
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` projects
  only open positions; `src/farmbench/engine/observe.ts#buildObservation`;
  the dashboard's `futuresCurveViews` in `src/_elysia/app/src/sessions/observation.ts`
  is a human-only curve board.
- **Observed:** an agent's per-round observation never carries the curve - it
  must already know to call `get_futures_curve`. Each row omits the contract
  year, while `src/farmbench/engine/markets.ts#futuresQuoteCents` silently prices
  a past delivery day as next year's contract, so two rows with the same
  `deliveryDay` are indistinguishable.
- **Fix:** add `deliveryYearIndex` and `daysToExpiry` to every row; optionally
  mirror a small curve slice into the sales observation beside
  `marketPositions`.

## FC-07 (Low) - Sales observation points open futures positions at `buy_futures`

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  (`enablingTool: 'buy_futures'` on every open position), versus
  `src/farmbench/tools/registry/quotes.ts#getFuturesPositions`
  (`enablingTool: 'close_position'`) and
  `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`.
- **Observed:** an agent in a margin call is told to open another hedge instead
  of curing or closing - the wrong next action.
- **Fix:** `marginCallRisk ? 'deposit_futures_margin' : 'close_position'`.

## FC-08 (Low) - `buy_futures` defaults to a same-day expiry and ignores the advertised `crop_id` alias

- **Where:** `src/farmbench/tools/registry/markets.ts#buy_futures`
  (`deliveryDay` defaults to `state.clock.day`; `stringArg(input, 'crop')`);
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` advertises
  `crop_id`/`cropId` for `buy_futures`.
- **Observed:** with no `deliveryDay` the position expires at tonight's
  settlement at spot - zero carry, fee paid - and the description never
  mentions that `deliveryDay` selects the contract. `crop_id: 'corn'` is
  accepted by the schema but resolves to `crop = ''` and returns
  `INVALID_HEDGE`; the ignored-argument policy does not flag it because the
  shared migration key list counts as the handler surface.
- **Fix:** require `deliveryDay` (or default to a genuinely deferred day such as
  the crop's harvest peak), read `stringArgAny(input, 'crop', 'cropId')`, and
  document the expiry argument in the tool description.

## FC-09 (Low) - Stale margin comment and an undeclared persisted field

- **Where:** `src/farmbench/engine/markets.ts#FuturesPosition` doc comment says
  "8% initial, 4% maintenance" while
  `#FUTURES_MAINTENANCE_MARGIN_RATE` is `0.06`;
  `src/farmbench/engine/market-system.ts#markFuturesToMarket` writes
  `marginFloorCents`, which `FuturesPosition` does not declare.
- **Chain:** `createMarketSystem` (Night) -> `markFuturesToMarket` -> persisted
  `market.positions[*].marginFloorCents` -> `stateHash`.
- **Observed:** the extra key enters canonical state through the spread object
  (so it is hashed) but is invisible to the type system and to invariants.
- **Fix:** update the comment to 6%; declare
  `readonly marginFloorCents?: number` or stop persisting it.

## FC-10 (Low) - Provenance and liveness debt around the curve and fee constants

- **Where:** `src/farmbench/engine/markets.ts#FUTURES_CARRY_BPS_PER_DAY`,
  `#EXCHANGE_FEE_BPS`, `#FUTURES_CONVERGENCE_DAYS`, `#_CARRY_BPS_PER_DAY`;
  `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`,
  `#deferredPayStorageFeeCents`;
  `src/farmbench/engine/market-system.ts#nightlyPositionMarks`.
- **Observed:** the 0.6 bps/day carry and 1 bp exchange fee are code literals
  with no `PROVISIONAL_REGISTER` row, no `SOURCE_REGISTER` row and no
  `CALIBRATION_BANDS` entry (the only futures-adjacent band is
  `contract-hta-lock-fee`, which is the elevator HTA fee).
  `CONTRACT_FEE_BANDS` is explicitly forward-family-only
  (`calibrated-finance.ts` lines 33-37), and its `deferredPayStorageFeeCents`
  helper has no production caller (only a unit test). `FUTURES_CONVERGENCE_DAYS`
  and `_CARRY_BPS_PER_DAY` are compatibility aliases with test-only reads.
  `nightlyPositionMarks` (and therefore `futuresPositionMarks`) has no
  production caller - the persistence happens in `markFuturesToMarket`.
- **Fix:** register or explicitly document each constant (as the convergence
  constant already is), wire the marks report into an operator readout or
  delete it, and charge or delete the deferred-pay storage helper in its own
  scenario.

## FC-11 (Low) - Futures maintenance margin borrows the livestock processor's reputation as a broker proxy

- **Where:** `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`
  (`getReputationScore(state, COUNTERPARTY.processor)`);
  `src/farmbench/engine/reputation.ts#COUNTERPARTY` has no broker key.
- **Chain:** `createMarketSystem` (Night) -> `enforceFuturesMaintenance` ->
  `futuresMaintenanceFloorCents` -> `getReputationScore`; the same helper is
  read by `depositFuturesMargin` and the sales observation.
- **Observed:** livestock processing outcomes move futures margin floors by
  +/-10%. There is no exchange/broker counterparty, so the "low-standing
  broker" the docstring describes is actually the processor.
- **Fix:** add a broker counterparty (or use a neutral constant) and document
  the choice.

## FC-12 (Low) - No fixed-seed artifact shows a held futures position realizing carry

- **Where:** `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS`
  (`futures_options_settlement`: `buy_futures` with `deliveryDay: 200`, then
  `close_position` in the same session);
  `docs/reference/scripted-year-baseline.json` mechanic scenario entry
  (committed-artifact: seed `"1"`, `outcome: "completed"`, `profitCents: -3`,
  `targetValueFlowCents: 3572`, `ledgerBalanced: true`, band 0.5-3x NAV);
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (no futures lens).
- **Observed:** the only committed seed-1 futures evidence is a same-instant
  round trip. By construction entry and exit share one quote authority, so
  P&L is ~0 and carry cannot appear; the 0.5-3 band would pass almost anything.
  No artifact asserts a carry delta net of fees.
- **Fix:** add a seed-1 lens or scripted scenario that opens a short deferred
  (or a near/deferred pair), holds across days, settles, and asserts the
  terminal NAV delta equals realized carry minus fees. Regenerate the
  reference artifact after review.

## Helper liveness in this lens

| Helper | Live caller? |
|---|---|
| `markets.ts#futuresQuoteCents` | yes - `buy_futures`, `get_futures_curve`, `roll_futures`, `futuresMarkPriceCents`, dashboard scalar |
| `markets.ts#futuresMarkPriceCents` | yes - `markFuturesToMarket`, `enforceFuturesMaintenance`, `depositFuturesMargin`, `close_position`, `roll_futures`, `get_futures_positions`, sales observation |
| `market-system.ts#futuresSettlementEntries` | yes - `close_position`, `roll_futures`, `settleExpiredFutures`, `enforceFuturesMaintenance`, ornamental release |
| `market-system.ts#futuresMaintenanceFloorCents` | yes - margin enforcement, deposit, positions tool, sales observation |
| `market-system.ts#futuresMarginAssetCents` | yes - `computeNav`, sales observation |
| `market-system.ts#nightlyPositionMarks` / `#futuresPositionMarks` | **no production caller** (FC-10) |
| `calibrated-finance.ts#deferredPayStorageFeeCents` | **no production caller** (FC-10) |
| `markets.ts#FUTURES_CONVERGENCE_DAYS` / `#_CARRY_BPS_PER_DAY` | compatibility aliases, test-only reads (FC-10) |

## Non-findings (checked, no defect)

- `futuresQuoteCents` is expiry-specific (seasonal ratio + 0.6 bps/day carry),
  deterministic, bushel-only fail-closed, and converges to spot at expiry.
- `buy_futures` prices entry from `futuresQuoteCents` (not spot), stores
  `expiryDay`/`expiryYearIndex`, and all settlement paths read them.
- `futuresSettlementEntries` is balanced for gains, small losses and
  beyond-margin losses; cash is never driven negative and the unpaid remainder
  becomes `accounts_payable`.
- Caller-supplied prices do not settle: `buy_futures` reads no price argument,
  and the boundary either rejects undeclared price keys or echoes them in
  `ignoredArgs` via `dispatcher#assertSourceDerivedArgs`.
- Futures margin is a real ledger asset counted in NAV at par, and the
  exchange fee is a real cash debit.
