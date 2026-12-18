# Findings and fixes - price-spike-event farmer

Severity-ranked. Every finding cites a file/symbol pair with its live-caller
chain or a fixed-seed probe result. No tests were run and no model provider was
invoked. Probe commands were inline `bun -e` scripts; they wrote no files.

Counts: **3 High, 7 Medium, 4 Low.**

---

## High

### H1. The book-value cap absorbs the price spike before it reaches cash

**Evidence**

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 698):
  for a lot with a positive book value the payable price is
  `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`.
- Live callers of that branch: `src/farmbench/engine/markets.ts#spotQuoteForLot`
  (line 874) -> `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  and `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`, line
  1757), `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`,
  line 1204).
- Book value is stamped at harvest:
  `src/farmbench/engine/harvest.ts#harvestToInventory` sets
  `valueCents = quantity * pricedCentsPerUnit`, and
  `src/farmbench/engine/crop-completion-harvest.ts` passes
  `valueCentsPerUnit = crop.base_price.amount_cents * settledValueFactor -
  dockageCentsPerUnit`. Corn's catalog base is 460c
  (`src/farmbench/catalog/data/crops/corn.json`), the same as the market's
  day-1 base.
- Dispatcher probe, seed 1, evening day 2, 100 bu corn, `sell_spot`:
  book 462c/bu -> revenue 46,200c **with and without** a 1.32x spike; book 300c
  -> 30,000c both; book 500c -> 46,300c vs 50,000c; unbooked -> 46,200c vs
  61,000c.

**Impact**

The spike's 32% lift is clipped to `max(0, book - prior close)` per unit. For a
par harvested lot (book == catalog base) the event is worth exactly zero; for a
lot booked below market it is worth zero as well. The doc comment on
`spotQuoteForLot` says the booked value is "retained for cost-basis accounting
only", but the settlement code uses it as a price ceiling.

**Fix**

- In `settledLotPriceCents`, settle commodity lots at
  `gradeAdjustedMarketPriceCents` and use the book value only for gain/loss
  accounting (or revalue the lot to the current engine close before sale).
  Keep the zero-quote refusal: a book value must never turn a zero market quote
  into cash.
- Keep `stateDerivedValueFactor` as the only way a persisted factor can raise a
  payable price.

---

### H2. `sell_spot` charges the spike as a bid/ask spread, so net proceeds fall

**Evidence**

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (lines 793-798) calls
  `spotSaleFrictionCents({bidUnitCents: effectivePrice, askUnitCents: unitPrice})`
  where `effectivePrice` is the settled (book-capped) price and `unitPrice` is
  the raw market quote.
- `src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents`
  (lines 307-331) charges
  `bidAskSpreadCents(bid, ask) * quantity`, and
  `#bidAskSpreadCents` (lines 12-16) is `max(0, round(ask - bid))`.
- The other friction caller, `src/farmbench/tools/registry/markets.ts`
  (`sell_product`, line 1095), passes `bid == ask`, so `sell_spot` is the only
  path that charges the market-to-settlement gap.
- Dispatcher probe, seed 1, 100 bu corn, `sell_spot`:

| book | quote plain | net plain | quote armed | net armed |
|---|---|---|---|---|
| 300c | 462 | 13,721 | 610 | **-1,083** |
| 462c | 462 | 46,085 | 611 | **31,181** |
| 500c | 463 | 46,184 | 611 | **38,772** |

**Impact**

Selling into a spike above book is worse than selling before it: the spread
charge equals the spike upside (plus the book gap) and is posted as a real
marketing debit. The persona's one edge is inverted on its primary outlet. The
friction docs describe round-trip trading cost
(`lat.md/engine-support.md#Commerce and friction`), not a one-way sale of owned
grain.

**Fix**

- Pass `askUnitCents: effectivePrice` (spread 0, as `sell_product` does), or
  charge a published catalog spread instead of `ask - bid`.
- If a real spread is intended, derive it from a constant/catalog value, never
  from the gap between the market quote and the settlement price.

---

### H3. On the default seed 1 the event never rolls in a 365-day year

**Evidence**

- `src/farmbench/engine/events.ts#createEventSystem` rolls each catalog event
  with `annualProbability = annual_probability * shockFrequencyMultiplierFor(...)`
  and `tickProbability = 1 - (1 - p) ** (1/1460)`.
- `src/farmbench/catalog/data/events/events.json` `price_spike`:
  `annual_probability: 0.2`, `duration_ticks: 4`.
- `src/farmbench/settings.ts#resolveSeed` defaults to `'1'` in fixed mode;
  `shockFrequencyMultiplierFor` resolves to 1 on standard difficulty.
- Probe P1 (exact RNG replication): seed 1 has 0 hits in 1,460 ticks; the first
  seed in 1..100 with a hit is 7 (day 24 night).
- Probe P2 (real event system, 1,460 ticks): seed 1 -> `price_spikes []`;
  seed 7 -> `[[24,"night",95,99]]`.

**Impact**

Four seasons in five, a seed-1-like run has no price spike at all, so the
persona cannot execute its loop. The agent cannot choose its seed (seasons share
a committed seed set), and the opening farm has no crop inventory anyway
(`src/farmbench/engine/scenario.ts#INVENTORY`).

**Fix**

- Raise `price_spike.annual_probability`, guarantee at least one markets event
  per season in `createEventSystem`, or publish persona seed sets in the season
  manifest.
- Keep the event reachable via `arm_disaster_campaign` only as an explicit
  operator choice, not as the hidden prerequisite.

---

## Medium

### M1. `spikeMultiplier` goes stale while the spiked price persists

**Evidence**

- `src/farmbench/engine/market-system.ts#createMarketSystem` recomputes
  `spikeMultiplier` every tick from active events, but
  `src/farmbench/engine/markets.ts#stepMarketPrices` only rewrites
  `pricesCents` on the evening phase.
- Probe: after a morning-start spike expired, at evening day 2
  `pricesCents.corn = 610`, `basePricesCents.corn = 462`,
  `spikeMultiplier = 1`.
- `MarketState.spikeMultiplier` is documented as "Active price-spike multiplier
  applied to the unshocked close" (`src/farmbench/engine/markets.ts`).

**Impact**

The observable multiplier and `marketEventReadout.active` say the spike is over
while the high price is still the sale quote for up to a day. An agent watching
the multiplier misses the window; an agent watching the price could sell
believing the spike is still active.

**Fix**

Write `pricesCents` and `spikeMultiplier` together in one function (move the
overlay into `stepMarketPrices` or a shared `applyPriceEventOverlay`) and reset
the overlay at expiry; add a probe pinning `pricesCents == basePricesCents *
spikeMultiplier`.

---

### M2. Two close authorities: the event overlay lives only in `createMarketSystem`

**Evidence**

- `src/farmbench/engine/marketing-plan.ts` (`marketClosesForDay`, line 77) calls
  `stepMarketPrices(market, seed, currentDay, 'evening', year)` directly - no
  events.
- `src/farmbench/engine/market-system.ts#createMarketSystem` is the only caller
  that applies the spike, and `src/farmbench/engine/markets.ts#recordMarketClose`
  records the spiked `pricesCents` into `closeHistory`.
- `src/farmbench/engine/marketing-plan.ts#realizedMarketPriceCents` prefers
  `closeHistory` and falls back to the replay.

**Impact**

Forecast verification and plan evaluation can score against a spiked close the
replay path never produces, and a restored/derived market read can disagree
with the live one by the whole spike.

**Fix**

Make every close writer go through one function that takes events (or make
`stepMarketPrices` event-aware); optionally tag `closeHistory` records with
`spikeMultiplier` so calibration can exclude event days.

---

### M3. `get_events` documents `action=summary`/`action=chains` but the schema rejects `action`

**Evidence**

- `src/farmbench/tools/registry/events.ts#eventsToolEntries` (`get_events`,
  order 5) reads `action`/`view` and its description says "Use action=summary
  ... action=chains".
- `src/farmbench/tools/registry.ts#readToolArgKeys` keeps `action` only when
  `/Actions?:/i` matches the description; "action=summary" does not match, so
  the generated read schema omits it.
- Dispatcher probe on a real session: `{action:'summary'}`, `{action:'list'}`,
  `{view:'summary'}` and `{action:'chains'}` all returned
  `VALIDATION_ERROR {"tool":"get_events","issues":[{"path":"","message":"must
  NOT have additional properties"}]}`; `{}` returned `OK []`.

**Impact**

The documented staged/magnitude view and the lifecycle-chain view are
unreachable. The summary is duplicated by `get_events_summary`, but the chain
status is not.

**Fix**

Add `action` to the `get_events` schema (enum `list|summary|chains`), or change
the description to `Actions: summary, chains` so `readToolArgKeys` keeps it.
Add a dispatch probe for every documented action.

---

### M4. `arm_disaster_campaign` mints a `price_spike` for free and repeatably

**Evidence**

- `src/farmbench/tools/registry/events.ts#eventsToolEntries`
  (`arm_disaster_campaign`, order 5.07): the `eventId` branch calls
  `src/farmbench/engine/events.ts#armCatalogEvent` and returns `OK` with no
  ledger posting and no per-year cap; the event id includes `startDay`.
- Probe: `{eventId:'price_spike', startDay:5}` returned
  `OK {eventId, startDay:5, severity:'low', durationTicks:4, enablingTool:'get_events'}`.

**Impact**

The 20% event economy is bypassed at will: an agent can summon the persona's
edge (and any other disaster) whenever a sale is planned. It also means the
"seeded event" story is not the only source of the spike.

**Fix**

Charge the published retainer (or a new event fee) for single-event arming, cap
it to one per crop year, and state the effect in the tool description.

---

### M5. A transient spike is locked into forward/HTA/basis contracts

**Evidence**

- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` reads
  `spotPrice = marketPrice(market, marketCropId)` (line 535) and prices
  `forwardOfferPriceCents(spotPrice)` (line 564); a `basis` contract stores the
  spiked spot too (line 599).
- Live caller: `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
  (`sign_marketing_contract`).
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  (`get_market_offers`) publishes `forwardPriceCents` from the same spiked spot.

**Impact**

A one-day overlay becomes a season-long receivable. This is the only channel
where the spike is not clipped by book value, and it is probably not what a
"spot price spike" should price: the agent can lock +32% (or +50% at the cap)
without delivering anything.

**Fix**

Price forward offers from the unshocked base (`basePricesCents`) plus the
seasonal/term structure, not the event overlay; or bound the event's
contribution to contract pricing explicitly.

---

### M6. `get_market_prices` dumps the whole market state and silently ignores its filter arguments

**Evidence**

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 19):
  `invoke: (state) => ({data: state.market ?? createMarketState()})` - the
  entire `MarketState`, including `closeHistory` (limit
  `MARKET_CLOSE_HISTORY_LIMIT` = 3650, `src/farmbench/engine/markets.ts`) and
  `priceProfiles`.
- The generated read schema keeps `cursor`, `days`, `from_day`, `limit`,
  `to_day`, `year_index`, `zone_id` via
  `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST`.
- Probe: `get_market_prices {limit: 2}` returned `OK` with all 19 crops and no
  `ignoredArgs`; `get_events_summary {limit: 1}` likewise.

**Impact**

The agent's main price read grows with run length and can hit the 512 KiB
`MAX_TOOL_RESULT_BYTES` cap (then truncates to a preview), and an agent that
believes it filtered the board gets the full one.

**Fix**

Project a compact view (current prices, base, multiplier, last close) and put
history behind paging; drop unread keys from the read schema or echo them in
`ignoredArgs`.

---

### M7. The core observation's `events` field is start-day-only

**Evidence**

- `src/farmbench/engine/observe-views.ts#buildObservationTail` (lines
  5236-5252) filters
  `event.startTick <= clock.ticks && event.yearIndex === clock.yearIndex &&
  event.day === clock.day` and maps to
  `DayEventObservation = Pick<EventState, 'id'|'eventId'|'name'|'phase'|'severity'>`.
- `src/farmbench/engine/observe.ts#buildObservation` publishes it as
  `events`.

**Impact**

An event that started yesterday and is still active is absent from the main
observation, with no window, magnitude or multiplier even on its start day. A
7-day campaign spike (M4) vanishes after day one; only the bounded notice list
still hints at it.

**Fix**

Filter on the active window (`startTick <= ticks < expiresAtTick`) and carry
`startTick`, `expiresAtTick`, `stage` and `magnitude` (or the applied
`spikeMultiplier`).

---

## Low

### L1. `rollEvents` and `stockOutImpact` have no live caller

**Evidence**

- `src/farmbench/engine/events.ts#rollEvents` is called only by
  `tests/unit/engine/livestock.test.ts` and
  `tests/unit/engine/events-chains-e.test.ts`; it keeps its own four-event
  `EVENT_CATALOG` (including `price_spike`) and a caller-supplied `pYear`,
  separate from `createEventSystem`'s catalog authority.
- `src/farmbench/engine/events-breadth.ts#stockOutImpact` is called only by
  `tests/unit/engine/events-chains-e.test.ts`.

**Impact**

Two event authorities that can drift, and advertised helpers with no live
effect. `lat.md/events-markets.md` names both as part of the event model.

**Fix**

Delete them, or make `rollEvents` delegate to the catalog roll and give
`stockOutImpact` a live caller (input-market rationing) or mark it advisory.

---

### L2. The event summary's magnitude is not the applied bump

**Evidence**

- `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth` reports
  `eventMagnitude(eventId, severity, rawSeverity)`; for `price_spike` that is
  the band midpoint 0.8.
- `src/farmbench/engine/market-system.ts#createMarketSystem` applies
  `1 + 0.8 * eventSeverityMagnitude(event)` = 1.32 for a low spike.
- `src/farmbench/tools/registry/events.ts#eventsToolEntries`
  (`get_events_summary`) exposes the former.

**Impact**

An agent sizing a sale from the summary overestimates the bump by ~2.5x and
gets no hint that the market multiplier is different.

**Fix**

Publish the applied `spikeMultiplier` alongside `magnitude`, and align the two
computations (see Stage 3).

---

### L3. The spike's trigger and lifecycle notices carry no enabling tool

**Evidence**

- `src/farmbench/engine/events.ts#createEventSystem` adds `enablingTool` only
  for `fire` (`respond_to_incident`) on triggered-event notices.
- `src/farmbench/engine/market-system.ts` (`priceSpikeLifecycleNotices`) emits
  `PRICE_SPIKE_START`/`PRICE_SPIKE_END` without an enabling tool.
- The staged watch/warning notices do carry one via
  `events.ts#eventEnablingTool` (`markets -> manage_markets`).

**Impact**

The actionable notices are the ones without a pointer, while the pre-onset
ones have it. Minor discovery gap for a text-only agent.

**Fix**

Stamp `enablingTool: 'get_market_prices'` (or `sell_spot`/`manage_markets`) on
`EVENT_PRICE_SPIKE`, `PRICE_SPIKE_START` and `PRICE_SPIKE_END`.

---

### L4. `market_crash` rolls but has no market effect

**Evidence**

- `src/farmbench/catalog/data/events/events.json` defines `market_crash`
  (annual_probability 0.08, markets+finance).
- `src/farmbench/engine/events.ts#createEventSystem` rolls every catalog event.
- `src/farmbench/engine/market-system.ts#createMarketSystem` handles only
  `eventId === 'price_spike'`; a repo-wide grep finds no other `market_crash`
  consumer outside the catalog, a realism band and
  `events-breadth.ts#EVENT_MAGNITUDES`.

**Impact**

The mirror event is notice-only, which makes the price-event family look
one-sided: spikes pay, crashes do not. It is adjacent to this lens (the prompt
does not audit market_crash), but it is the same seam.

**Fix**

Wire `market_crash` through the same overlay with a negative multiplier (and
the same magnitude/ceiling treatment), or remove it from the catalog until it
has an effect.

---

## Passing checks (for the record)

- Event rolling is live through `createStandardSystems` -> `createEventSystem`.
- `EVENT_MAGNITUDE_CEILING` allows a real bump (1.32x low, 1.5x cap).
- The spike is applied to the unshocked close and does not compound.
- The bumped close persists and is read by every crop sale outlet.
- Caller-supplied sale prices are rejected at the tool layer
  (`CALLER_PRICING_IGNORED`) and ignored at settlement unless state-derived;
  sample-grade lots always settle at the engine quote.
- `PRICE_SPIKE_START`/`PRICE_SPIKE_END` notices are id-keyed and bounded.
