# Findings and fixes — futures position

Re-derived from current source on 2026-12-18. All findings are **source-verified**; no runtime probe was run. Severity: Critical (core-loop blocker, state corruption, harness crash, money mint) · High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · Medium (partial mechanic, hidden state, material agent friction) · Low (localized schema/document/helper drift).

Resolved-since-prior-audit items (FUT-01, FUT-02, prior FUT-C, FUT-03 caveat) are in [README.md](README.md#resolved-since-prior-audit) and are **not** re-reported as open.

---

## FUT-04 — Medium [source-verified] — count-based futures position ids can collide, and no invariant catches it

**Where:** `src/farmbench/tools/registry/markets.ts#buy_futures`, line 1230:
`const id = FUT-${year}-${day}-${String((market.positions?.length ?? 0) + 1).padStart(3, '0')}`.

**Why it is a defect:** the suffix is derived from the *current live array length*. Futures positions are removed on close (`close_position`, lines 1362–1364), on expiry (`settleExpiredFutures`, lines 2088–2097) and on liquidation (`enforceFuturesMaintenance`, lines 1416–1421). Open A (…`FUT-1-10-001`), open B (…`FUT-1-10-002`), close A: array length is 1; the next open allocates `FUT-1-10-002` again. `close_position`, `depositFuturesMargin` and both Night enforcement paths resolve by `findIndex(candidate.id === positionId)`, so the second live position with the id `002` is unreachable by id, and the two records cannot be settled independently. `src/farmbench/engine/state/invariants.ts#assertUniqueIds` checks parcels, machines, loans, structures, lots, herds, apiary, events, obligations, notices, scheduled items, work orders, fields, leases and workers — but **not** `state.market.positions` — so the duplicate survives `runTick` → `assertStateInvariants` and the year boundary. This is hidden state / a partial mechanic, not a money mint (all postings stay balanced), hence Medium.

**Exact fix:**
1. Add `readonly nextFuturesPositionSequence?: number` to `MarketState` in `src/farmbench/engine/state/types.ts`, seeded monotonically on load.
2. In `src/farmbench/tools/registry/markets.ts#buy_futures`, replace line 1230 with a high-water allocator mirroring `src/farmbench/tools/registry/advanced-systems.ts#nextOptionPositionSequence`: `seq = Math.max(market.nextFuturesPositionSequence ?? 1, highestNumericSuffix(live ids) + 1)`, format `FUT-<year>-<day>-<padStart(3,'0')>`, write `nextFuturesPositionSequence: seq + 1` into the returned `market`, and reject a caller-supplied id that already exists with `DUPLICATE_POSITION_ID`.
3. In `src/farmbench/engine/state/invariants.ts#assertUniqueIds`, add `assertUnique((state.market?.positions ?? []).map(p => p.id), 'market position')`.

**Positive regression:** open → close → open → open on the same day yields three distinct ids, and each live position can be closed and deposited against independently.
**Negative regression:** a state containing two live positions with the same id fails `assertStateInvariants` with `state contains duplicate market position IDs`; a caller-supplied duplicate id is refused with `DUPLICATE_POSITION_ID` and no ledger posting.

---

## FUT-05 — Medium [source-verified] — `buy_futures` ignores the `crop_id`/`cropId` spelling its schema advertises

**Where:** `src/farmbench/tools/registry/markets.ts#buy_futures`, line 1149: `const crop = stringArg(input, 'crop');`. The generated closed schema (`src/farmbench/tools/input-schema-fallbacks.json#tools.buy_futures`) advertises both `crop` and `crop_id`; `TOOL_ARG_ALIASES` maps `crop_id → cropId` (`src/farmbench/tools/registry-types.ts`, line 277) and `normalizeToolArgKeys` mirrors it, but the handler never reads `cropId`. `get_futures_curve` by contrast uses `stringArgAny(input, 'cropId', 'crop')` (`quotes.ts`, line 158).

**Why it is a defect:** an agent that passes the conventional entity-id spelling `{crop_id: 'corn', qty: 10}` (or the mirrored `cropId`) gets `crop === ''`; `bushelOnlyCropBlock('')` returns null, `futuresQuoteCents` returns 0 for an unknown crop and the tool rejects with `INVALID_HEDGE / 'no futures quote available'`. The capability is reachable only through the undocumented-by-convention `crop` key. This is material agent friction on the opening gate of the single audited instrument — Medium, not High, because the tool itself is not dead.

**Exact fix:** change `buy_futures` to `const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id');` and add `buy_futures: [['crop', 'cropId', 'crop_id'], ['qty', 'quantityBu']]` to `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts` so an empty call fails at the boundary with a named path. Do **not** repoint the global `crop_id → cropId` alias (it is shared with other tools).

**Positive regression:** `{crop: 'corn', qty: 10}`, `{cropId: 'corn', qty: 10}` and `{crop_id: 'corn', quantityBu: 10}` each open one position with a single margin posting.
**Negative regression:** `{}` is rejected by `validateToolArgs` with a `VALIDATION_ERROR` naming `crop`; `{cropId: 'rose_bunch', qty: 10}` returns the bushel-only block code with no ledger posting.

---

## FUT-06 — Medium [source-verified] — margin-call cure-by deadline is absent from the deadline wall

**Where:** `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` stamps `marginCallDeadlineDay = clock.day + FUTURES_MARGIN_CURE_DAYS` and `marginCallYearIndex = clock.yearIndex` (lines 1379–1380) and emits a `MARGIN_CALL` notice with `enablingTool: deposit_futures_margin` (lines 1385–1395), but `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes only `futures:expiry` for each position (lines 684–692), and `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations` adds only `futures_expiry:${id}` (lines 286–289).

**Why it is a defect:** the agent's canonical deadline wall (`get_upcoming_obligations` and `Observation.deadlines`) shows the contract expiry but never the 3-night cure-by. The cure-by is discoverable only in the notice text, in `get_futures_positions`' raw `...position` spread, and in the persona-gated `marketPositions` slice — which is pruned before nearly every other slice by `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` (line 67) under a 900-char budget. A missed deadline liquidates the position, so the omission is consequential. The prompt explicitly treats a hidden margin call as agent friction — Medium.

**Exact fix:** in `namedDeadlines`, add a second push per position when `marginCallDeadlineDay !== undefined`, keyed `futures:margin-cure:${position.id}`, kind `futures_margin_cure`, year `position.marginCallYearIndex ?? yearIndex`, day `marginCallDeadlineDay`, enabling tool `deposit_futures_margin`; mirror it in `get_upcoming_obligations` via `add('futures_margin_cure:' + position.id, position.marginCallDeadlineDay, 'deposit_futures_margin')` guarded on the stored year matching. Add `MARGIN_CALL: 'deposit_futures_margin'` to the notice-code → tool map in `observe-alerts.ts` (line ~4476) as a fallback for notices that drop the explicit field.

**Positive regression:** a day-200 call with deadline day 203 appears in `get_upcoming_obligations` and `Observation.deadlines` with `deposit_futures_margin`; a curing deposit removes the row and the `marginCallDeadlineDay` field.
**Negative regression:** a position with no call produces no margin-cure row; a prior-year call does not reappear as an undated row after the year boundary.

---

## FUT-07 — Low [source-verified] — maintenance floor is attributed to processor standing, with no futures-side writer

**Where:** `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, line 1237: `getReputationScore(state, COUNTERPARTY.processor)`. `src/farmbench/engine/reputation.ts#COUNTERPARTY` (lines 16–40) has no broker key, and no futures open/close/liquidation path calls `adjustReputation` or `recordDefaultReputation`. Design docs call the driver "a low-standing broker" (`lat.md/events-markets.md`, line 23; `lat.md/finance.md`, line 85).

**Why it is a defect:** the floor is correctly persisted-state-derived and never caller-supplied, so this is not an exploit; but the documented counterparty identity and the code disagree, and neither futures profits nor a futures liquidation builds or damages the score that prices the next call. Localized intent/drift — Low.

**Exact fix:** add `broker: 'futures_broker'` to `COUNTERPARTY`, pre-seed it via `Object.values(COUNTERPARTY)`, change `futuresMaintenanceFloorCents` to `getReputationScore(state, COUNTERPARTY.broker)`, and add a bounded `recordBrokerStanding` writer invoked once per cash-settled close/expiry/liquidation. Update the two `lat.md` sentences after the audit (not during it).

**Positive regression:** a broker score of 15 produces a higher floor than a neutral 50 at the same mark and quantity; one settled futures ticket moves the broker score once.
**Negative regression:** changing only processor standing leaves the futures floor unchanged; an untouched farm gets exactly `round(notional × 0.06)`.

---

## FUT-08 — Low [source-verified] — `get_futures_curve` closed schema omits `deliveryDays`

**Where:** `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`, line 175 reads `input['deliveryDays']` (default `[30, 60, 90, 120, 180, 270]`), but the tool has no hand-written `inputSchema`; `src/farmbench/tools/registry.ts#fallbackInputSchema` + `#readToolArgKeys` keep only allowlisted/filter/id-ending keys for read tools, and `deliveryDays` is neither in `READ_ARG_ALLOWLIST` (lines 304–328) nor id-ending. Generated schemas set `additionalProperties: false` (line 457), and dispatch validation uses that closed schema (`src/farmbench/runner/tool-validation.ts`, lines 290–315).

**Why it is a defect:** the agent cannot pass a custom delivery-day set through the provider surface even though the handler supports it; the call is rejected as `VALIDATION_ERROR` before the handler. Low because the default curve still publishes and `buy_futures` can still be reached.

**Exact fix:** add `get_futures_curve: ['cropId', 'crop', 'deliveryDays']` to `CROSSFIX_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` (or declare `inputSchema: schemaWithExtraArgs('get_futures_curve', 'markets', { deliveryDays: { type: 'array', items: { type: 'integer', minimum: 1, maximum: 365 } } })` in `quotes.ts`).

**Positive regression:** `{cropId: 'corn', deliveryDays: [60, 120]}` returns exactly two engine-quote rows with `enablingTool: 'buy_futures'`.
**Negative regression:** `{deliveryDays: [0, 366, 'x']}` is refused by the closed schema, and the handler still filters any out-of-range numeric day.

---

## FUT-09 — Low [source-verified] — observation type/slice drift and misleading `enablingTool` on open positions

**Where:** `src/farmbench/engine/observe.ts#SalesMarketPositions.futures` (lines 2234–2250) omits `maintenanceFloorCents`, `equityCents` and `marginCallAmountCents`, although `src/farmbench/engine/observe-views.ts#buildSalesView` emits them (lines 1410–1412). It always sets `enablingTool: 'buy_futures'` (line 1422), even when `marginCallRisk` is true and `deposit_futures_margin` is the actual next step. `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` places `marketPositions` second from last, so it is pruned before most other slices under the 900-char budget (lines 48, 51–69).

**Why it is a defect:** the published type under-states the runtime payload and gives an already-open, called position an opening tool as its "next enabling tool" — a small but misleading perception gap. Low because `get_futures_positions` and the `MARGIN_CALL` notice still disclose the truth.

**Exact fix:** extend the `SalesMarketPositions['futures']` interface in `observe.ts` with the three emitted fields; in `observe-views.ts` set `enablingTool: marginCallRisk ? 'deposit_futures_margin' : 'close_position'`; move `marketPositions` ahead of `buyerTerms`/`marketing`/`assetSales` in `SALES_SLICE_PRUNE_ORDER` for market-facing personas.

**Positive regression:** a called position in a market persona's observation shows floor, equity, shortfall and `enablingTool: deposit_futures_margin`.
**Negative regression:** a flat open position shows `enablingTool: close_position` and no phantom margin-call amount.
