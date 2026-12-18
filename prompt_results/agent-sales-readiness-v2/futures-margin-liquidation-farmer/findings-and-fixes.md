# Findings and fixes

Severity: **Critical** = blocks the loop for an agent using the advertised surface;
**High** = mints value / misstates NAV / corrupts settlement state;
**Medium** = reachable but wrong, unobservable or gameable;
**Low** = provenance, dead code or evidence debt.

Evidence kinds: **source** = file/symbol with live-caller chain; **probe** = fixed-seed
(1) dispatcher/engine probe run in this session (no test suite, no model provider);
**artifact** = committed JSON/Markdown.

---

## F1 (Critical) — `buy_futures` cannot be called from its own provider schema

- **Where:** `src/farmbench/tools/registry.ts#fallbackInputSchema` →
  `#mutationToolArgKeys` (lines 392–413, 435–465) generate the schema for
  `src/farmbench/tools/registry/markets.ts#buy_futures` (order 63). The description
  (markets.ts lines 1145–1146) never mentions "crop" or "quantity", so both are pruned.
- **Observed (probe):** provider properties are
  `["action","deliveryDay","deliveryDays","delivery_slot","enforceDelivery","nightMove","openBreaches","payForSandbags","priceCentsPerBu","price_basis","side","verb","dry_run"]`.
  Seed-1 dispatcher call `buy_futures {side:'long', deliveryDay:300}` →
  `INVALID_HEDGE`; the same call with undeclared `{crop:'corn', qty:100}` → `OK`
  (position `FUT-0-1-001`, margin 3,704c).
- **Why it matters:** a schema-driven agent cannot open a hedge at all; the tool only
  works if the model guesses arguments that are not in the contract.
- **Fix:** declare a closed `inputSchema` on the entry:
  `{action?, crop|cropId|crop_id, qty|quantityBu, side?, deliveryDay?}`. Do not add it to
  `REQUIRED_TOOL_ARGS` without a hand-written schema: `withRequiredArgs` spreads the
  whole migration vocabulary for non-read tools (`registry.ts` line 769).

## F2 (High) — Futures position ids collide; fees are suppressed and state becomes ambiguous

- **Where:** `src/farmbench/tools/registry/markets.ts#buy_futures` line 1230 and
  `src/farmbench/tools/registry/advanced-systems.ts#roll_futures` line 1722:
  `FUT-${yearIndex}-${day}-${String(positions.length + 1).padStart(3,'0')}`. The
  exchange fee once-key is `futures-exchange-fee:<id>:open` (`markets.ts` line 1265).
  Margin-call notice ids embed the position id (`market-system.ts` lines 1388, 1425).
- **Observed (probe, seed 1 dispatcher):** open A (`FUT-0-1-001`), open B
  (`FUT-0-1-002`), close A, open C → book `FUT-0-1-002,FUT-0-1-002`. The third open's
  cash fell 1,876c, exactly the margin, with zero exchange fee. `close_position` and
  `deposit_futures_margin` resolve by id and act on the first match.
- **Why it matters:** the agent can close or fund the wrong position, fees leak, and two
  same-id positions breaching on one Night emit duplicate notice ids, which
  `invariants.ts#assertUniqueIds` (line 1394) rejects at Night close as a harness error.
- **Fix:** persist a monotonic `nextFuturesPositionSequence` (like
  `workOrderIdSequence`) or use `max(existing suffix) + 1`; add futures ids to
  `assertUniqueIds`.

## F3 (High) — NAV ignores unrealized futures P&L; margin is valued at par in both bases

- **Where:** `src/farmbench/engine/scoring.ts#rawNavSums` line 819
  (`margin = futuresMarginAssetCents(state)`), `#assembleNav` line 907/966,
  `FORCED_LIQUIDATION_HAIRCUTS.margin = 1` (line 1069), `RAW_HAIRCUTS.margin = 1`
  (line 1101). The only mark report, `market-system.ts#nightlyPositionMarks`, has no
  production caller.
- **Observed (probe, seed 1):** 1,000 bu long at 502c, margin 40,160c. Spot at 500c:
  `nav 22564950`, margin bucket 40,160, equity 40,160. Spot crashed to 50c:
  `nav 22564950`, margin bucket 40,160, unrealized −452,000, equity −411,840.
- **Why it matters:** a losing position is invisible to the score until it is realized;
  an agent can hold a deep loss past the season boundary (especially with a delivery day
  that rolls to next year) and keep the terminal NAV. The forced basis has the same
  blind spot for bankrupt runs.
- **Fix:** add a signed `futuresUnrealizedCents` bucket (or value margin at
  `margin + unrealized`, floored at zero with the loss in obligations) in both holding
  and forced bases, fed by `nightlyPositionMarks`; apply the same rule to option marks.

## F4 (High) — `deposit_futures_margin` omits `amountCents`; a conforming call is a `HARNESS_ERROR`

- **Where:** `src/farmbench/tools/registry/markets.ts#deposit_futures_margin` (order
  64.5); provider properties are
  `["action","callPct","openBreaches","position","positionId","verb","dry_run"]`.
  `src/farmbench/engine/market-system.ts#depositFuturesMargin` line 1275 returns
  `INVALID_DEPOSIT`, which is **not** in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`.
- **Observed (probe, seed 1 dispatcher):** `deposit_futures_margin {positionId}` →
  `code: HARNESS_ERROR`, status `error`. With undeclared `amountCents` the deposit
  proceeds.
- **Why it matters:** an agent that follows the schema both fails to cure the call and is
  charged with a harness fault, which can poison attempt classification.
- **Fix:** register `INVALID_DEPOSIT` (or return `VALIDATION_ERROR` with a field path),
  and declare `amountCents|amount` in a closed schema.

## F5 (Medium) — `get_futures_curve`'s only selector is unreachable; unread filters are advertised

- **Where:** `src/farmbench/tools/registry/quotes.ts#getFuturesCurve` reads only
  `input['deliveryDays']` (line 175); `registry.ts#readToolArgKeys` (lines 346–389) drops
  it from the provider schema.
- **Observed (probe):** provider properties
  `["crop_id","days","fromDay","limit","structure_id","toDay","yearIndex","zone_id"]`;
  `validateToolArgs(curve, {cropId:'corn', deliveryDays:[30,60]})` → `ok:false`,
  `/ : must NOT have additional properties`. `{cropId:'corn', fromDay:1, toDay:30,
  limit:5}` and `{yearIndex:0, zone_id:'Z1', structure_id:'S1'}` → `ok:true` and are
  ignored by the handler.
- **Why it matters:** the agent cannot request a delivery day, and the schema invites
  filters that do nothing.
- **Fix:** hand-write a closed schema `{cropId|crop, deliveryDays?}` and drop the rest,
  or add `deliveryDays` to `READ_ARG_ALLOWLIST` and alias `days` to it.

## F6 (Medium) — Futures trade non-bushel crops with no unit, so per-lb/kg quotes are read as per-bushel

- **Where:** `src/farmbench/engine/markets.ts#futuresQuoteCents` line 706 gates only on
  `bushelOnlyCropBlock` (flowers), while `#marketPriceUnit` (line 320) publishes
  `sunflower: 'lb'`, `hay/silage: 'kg'`. `buy_futures` and `get_futures_curve` do not
  publish a unit.
- **Observed (probe):** `marketPriceUnit('sunflower') = lb`; curve `spotCents: 25`;
  `buy_futures {crop:'sunflower', qty:100}` → `OK`, notional 2,500c, margin 200c,
  `quantityBu: 100`. `hay` (kg) also opened.
- **Why it matters:** notional, margin and P&L are wrong by the unit conversion
  (≈30 lb/bu for sunflower), and an agent cannot tell from the tool output.
- **Fix:** refuse futures unless `marketPriceUnit(crop, market.priceProfiles) === 'bu'`,
  or carry an explicit contract unit/multiplier in `FuturesPosition` and all quotes.

## F7 (Medium) — An advertised caller price is silently discarded, not rejected or echoed

- **Where:** `buy_futures` provider schema includes `priceCentsPerBu` (and
  `price_basis`) but the handler never reads them and returns no `ignoredArgs`
  (`markets.ts` lines 1147–1291). `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs`
  (lines 134–160) accepts every `ECHOED_SOURCE_ARG_KEYS` member without verifying the
  echo.
- **Observed (probe):** `validateToolArgs(buy_futures, {priceCentsPerBu:999})` →
  `ok:true, ignoredArgs:[]`; dispatcher with `priceCentsPerBu:1` → `OK`,
  `ignoredArgs:null`, engine margin.
- **Why it matters:** the docs promise the discarded value is returned; an agent cannot
  tell whether its price had any effect.
- **Fix:** remove the keys from the schema or echo them in `ignoredArgs`; make
  `unsupportedToolArgs` reject an "echoed" key that the handler did not echo.

## F8 (Low) — `nightlyPositionMarks` (and its two builders) have no production caller

- **Where:** `src/farmbench/engine/market-system.ts#nightlyPositionMarks` line 1947,
  `#futuresPositionMarks` line 1870, `#optionPositionMarks` line 1924. Only
  `tests/unit/engine/enh-lending-desk.test.ts` imports it.
- **Docs claim:** `lat.md/finance.md` line 33 presents it as the nightly report.
- **Fix:** consume it in observation/`get_nav_breakdown`/score cards, or delete it and
  update the doc.

## F9 (Medium) — A margin call cured by the market is never cleared

- **Where:** `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` line 1363
  (`if (equity >= floor) continue;`).
- **Observed (probe, seed 1):** crash night 31 → `call:34`; recovery nights 32–33 still
  `call:34`; dip on night 35 → immediate `MARGIN_LIQUIDATION` with no fresh call.
- **Fix:** clear `marginCallDeadlineDay`/`marginCallYearIndex` in the `equity >= floor`
  branch (optionally emit `MARGIN_CALL_CLEARED`).

## F10 (Low) — Stale margin-model comment

- **Where:** `src/farmbench/engine/markets.ts#FuturesPosition` doc comment (line 102)
  says "8% initial, 4% maintenance"; `FUTURES_MAINTENANCE_MARGIN_RATE` is 0.06 (line 136).
- **Fix:** update the comment.

## F11 (Low) — Persisted mark fields with no reader

- **Where:** `FuturesPosition.lastMarkYearIndex`, `lastMarkDay`, `marginFloorCents`
  (`markets.ts` lines 117–124 plus the augmentation in `market-system.ts` lines
  108–113) are written by `markFuturesToMarket` (lines 1976–1978) and read nowhere.
- **Why it matters:** they enter the canonical hash and state size without a consumer.
- **Fix:** remove them or read them in the observation/report.

## F12 (Low) — No futures-position invariant or margin reconciliation

- **Where:** `src/farmbench/engine/state/invariants.ts#assertUniqueIds` (lines
  1357–1429) has no `market.positions`; `invariants-advanced-systems.ts` validates
  options (line 665) but not futures.
- **Observed (probe):** two live positions with id `FUT-0-1-002` passed every dispatcher
  invariant check.
- **Fix:** validate futures positions (id uniqueness, side, positive quantity, integer
  non-negative margin, expiry range) and assert
  `accountBalanceCents(ledger,'margin') === Σ position.marginCents + option margin`.

## F13 (Medium) — Deposit cures against the stale stored mark, not the live quote

- **Where:** `src/farmbench/engine/market-system.ts#depositFuturesMargin` lines
  1297–1306 (`position.markCents ?? futuresMarkPriceCents(...)`).
- **Observed (probe, seed 1):** short 100 bu, night 31 stored mark 602c → call; live
  price moved to 702c; a 9,600c deposit cleared the call while live equity was −6,384c
  against a live floor of 4,212c.
- **Fix:** always recompute `futuresMarkPriceCents` for the cure decision.

## F14 (Medium) — The maintenance floor uses livestock-processor reputation as "broker" standing

- **Where:** `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` line
  1237 reads `getReputationScore(state, COUNTERPARTY.processor)`; there is no broker key
  in `src/farmbench/engine/reputation.ts#COUNTERPARTY`.
- **Docs claim:** `lat.md/events-markets.md` says a low-standing **broker** widens the floor.
- **Why it matters:** livestock processing outcomes silently change futures margin
  requirements, and the documented broker authority does not exist.
- **Fix:** add a `futuresBroker` counterparty and key the floor to it, or use a neutral
  factor and drop the claim.

## F15 (Low) — `get_futures_positions` readout gaps

- **Where:** `src/farmbench/tools/registry/quotes.ts#getFuturesPositions` lines 684–717.
- **Observed:** unrealized P&L is unrounded (`(mark − entry) × quantityBu`), while every
  settlement rounds; `enablingTool` is always `close_position`, even when the book is
  empty or `marginCallRisk` is true; no `marginCallAmountCents`/`marginCallRisk` row.
- **Fix:** `Math.round`; choose the enabling tool from state
  (`deposit_futures_margin` when a call is active, `buy_futures` when flat); publish the
  call amount.

## F16 (Low) — Observation slice points an open position at `buy_futures`

- **Where:** `src/farmbench/engine/observe-views.ts` lines 1379–1424 (`enablingTool:
  'buy_futures'` on every futures row).
- **Fix:** point at `deposit_futures_margin` when `marginCallRisk`, else
  `close_position`/`roll_futures`.

## F17 (Low) — Margin-call deadline breaks across the crop-year boundary

- **Where:** `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` lines
  1364–1367: `deadline = day + 3` may exceed 365, and `clock.yearIndex !==
  marginCallYearIndex` marks it overdue on day 1 of the next year (instead of day 2).
- **Fix:** store an absolute day (`absoluteRunDay`) and compare absolute days.

## F18 (Low) — No exchange fee on expiry or forced liquidation

- **Where:** `postExchangeFee` is called only on open, close and roll
  (`markets.ts` lines 1261, 1343; `advanced-systems.ts` line 1714). `settleExpiredFutures`
  and `enforceFuturesMaintenance` post none.
- **Observed (probe, seed 1):** same-day expiry returned exactly the posted margin
  (cash +4,000c, margin 4,000→0) with no fee; a voluntary close of the same size paid the
  close-side fee.
- **Fix:** charge the settlement side on expiry/liquidation too, or document that
  settlement is free and say so in the tool description.

## F19 (Low) — The `margin` account mixes futures and option margin under a "Futures margin" label

- **Where:** `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` line 66 names the single
  asset "Futures margin"; `advanced-systems.ts#open_option` lines 1203–1218 debits the
  same account.
- **Fix:** split an `option_margin` account, or rename the bucket and include both.

---

## Probe index

All probes ran with `bun` in this checkout, seed `1`, no test runner and no model
provider.

1. **Schema probe** (`findTool` + `validateToolArgs`): printed provider property lists
   for `buy_futures`, `close_position`, `deposit_futures_margin`, `roll_futures`,
   `get_futures_curve`, `get_futures_positions`, and validation outcomes for
   `deliveryDays`/`priceCentsPerBu`.
2. **Dispatcher probe** (`createRun({seed:'1'})` + `createSession` + `invokeTool`):
   advertised-only buy → `INVALID_HEDGE`; buy with `priceCentsPerBu:1` → `OK` and
   `ignoredArgs:null`; two buys, close, third buy → duplicate id `FUT-0-1-002` and a
   zero-fee open; deposit with no amount → `HARNESS_ERROR`.
3. **Maintenance probe** (`createMarketSystem().run` at Night on seed 1): crash →
   call day 34 → liquidation at night 34 with margin 0 and AP 41,184 on a balanced ledger.
4. **Self-cure probe:** recovery on nights 32–33 leaves `call:34`; dip on night 35
   liquidates immediately.
5. **Stale-cure probe:** 9,600c deposit clears a short's call at stored mark 602c while
   live mark 702c gives equity −6,384c vs floor 4,212c.
6. **NAV probe** (`computeNav`): 1,000 bu long, spot 502→50, NAV unchanged at
   22,564,950c while equity fell to −411,840c.
7. **Unit probe:** sunflower (`lb`) and hay (`kg`) curves and positions open successfully
   with no unit.
8. **Expiry-fee probe:** same-day expiry returns exactly the posted margin, no fee.
