# Findings and fixes - livestock sale logistics

Re-audit after remediation, static only: **no runtime probe was run** (no tests, no
check chain, no 365-day season). Evidence labels: **source-verified** (read in
current `src/`), **committed-artifact** (generated reference data in the repo),
**historical** (prompt/report text, not re-proven).

Prior-id mapping: the existing report used `H1/M1/M2/L1/L2`; the older
`docs/issue-registry.json` series used `SL-01..SL-06`. They reconcile as
`H1 = SL-03`, `M1 = SL-02`, `M2 = SL-08`, `L1 = SL-13`, `L2 = SL-14`; `SL-01`,
`SL-04`, `SL-05`, `SL-06` keep their registry ids. New findings continue the
`SL-` series.

## Resolved since previous audit

- **Pickup risk is forward-looking - verified (source-verified).**
  `src/farmbench/tools/registry/foundation.ts#herdStatus` (~lines 331-347)
  filters `state.scheduled` to `dueOrdinal >= today`, sorts by ordinal and reads
  weather for the *future due day*, not the current day. This matches the
  prompt's remediation note.
- **Sale counterfactual is present - verified as present, but only as a proxy
  (source-verified + committed-artifact).** The lens
  `weather-livestock-sale-logistics-farmer` exists at
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` (~line 1081) using
  `herdLens(..., 'herd value + health', HEALTHY, WEAK, ['delivered','delayed'])`.
  Its committed result in `docs/reference/scripted-year-baseline.json`
  (~lines 835-843) is `deltaCents: 418333` with the same
  `carefulHash`/`controlHash` as eleven other herd lenses, so it does not test
  sale logistics. Tracked as open finding SL-11.
- No other prior finding is fully resolved from current source; the status of
  each is in the table below.

| Prior finding | Status now |
|---|---|
| SL-01 missed pickup never posts a loss | Still present (High) |
| SL-02 / M1 no pre-emptive reschedule or cancel | Still present (Medium) |
| SL-03 / H1 oracle pickup risk | Partially resolved - now targets the future due day, still reads exact weather (Medium) |
| SL-04 `pickupDay` day-of-year only | Still present (Low) |
| SL-05 `weight` silently ignored | Still present, wider than reported (Low) |
| SL-06 repeated misses compound uncapped | Still present (Low) |
| SL-08 / M2 risk band has no probability | Still present (Medium) |
| SL-13 / L1 forced-miss ceilings unpublished | Still present (Low) |
| SL-14 / L2 fixed three-day reschedule | Still present (Low) |

Count: 0 fully resolved among the nine prior file/registry findings, 1 partially
resolved, 8 still present; 8 new findings.

## High

### SL-01. A missed processor pickup never writes off the receivable, so NAV keeps the full payment

- Status: **Still present** (prior registry SL-01).
- Evidence (**source-verified**): `sellLivestockProduct` books the processor
  sale to `receivables` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`,
  ~line 1489, `proceedsAccountId: 'receivables'`); `send_to_processing` does the
  same (`src/farmbench/tools/registry/markets.ts`, ~line 1911). On a miss,
  `src/farmbench/engine/livestock.ts#createLivestockSystem` (~lines 720-744) only
  lowers `item.amountCents` and moves the due date - it posts no ledger entry.
  `src/farmbench/engine/market-system.ts#settleProcessingItems` (~lines 1136-1173)
  later collects the reduced amount into cash. The uncollected remainder stays
  on `receivables`, which NAV prices at par
  (`src/farmbench/engine/scoring.ts`, ~lines 811 and 1050-1095). The existing
  delivery-miss path shows the missing pattern:
  `postMarketRealizedLoss` (`market-system.ts`, ~lines 143-171) debits `losses`
  and credits cash for missed `kind: 'delivery'` windows
  (`applyDeliveryWindowMisses`, ~lines 1023-1116), but processing items are not
  in that branch.
- Impact: the advertised "payment cut 20%" is real for cash timing but invisible
  to NAV and profit - the agent is not punished on the score for a missed
  pickup, and a pickup that never settles keeps its receivable forever. The
  lens's central consequence is cosmetic on the score.
- Fix: in the miss branch of `createLivestockSystem`, call the same realized-loss
  seam for `amountCents - reducedAmount`: extend `MarketRealizedLossCategory`
  with `'pickup'` and widen `postMarketRealizedLoss`'s `creditAccountId` from
  `'inventory' | 'cash'` to include `'receivables'` (`market-system.ts`,
  ~lines 129-171), then update `MarketRealizedLossObservation`. Add a unit test
  asserting `receivables` falls by the cut and `losses` rises by the same
  amount.

### SL-07. Provider schemas omit the quantities the processor mutations require

- Status: **New**.
- Evidence (**source-verified** + **committed-artifact**): the `sell_product`
  handler requires a positive `quantity`/`qty`
  (`registry-livestock-sales.ts`, ~lines 635-645) and reads `pickupDay`,
  `schedulePickup` and `channel` (~lines 551-565, 1436-1455), but its registered
  description (`src/farmbench/tools/registry/markets.ts`, ~lines 909-918) never
  names quantity or pickup timing. For mutation tools without a hand-written
  schema, `src/farmbench/tools/registry.ts#mutationToolArgKeys` (~lines 391-413)
  keeps only argument keys whose words appear in the description, so
  `quantity`, `pickupDay` and `schedulePickup` are dropped. The exported
  provider schema in `docs/reference/tools/markets-7.json` confirms it: the
  `sell_product` properties are
  `action, channel, channelCapLb, dry_run, grainLotId, inputProductId,
  inventoryLotId, lot_id, mineralLotId, outputProductId, premiumChannel,
  priceCentsPerBu, price_basis, product, product_id, proteinLotId, seed_lot_id,
  sourceLotId, verb` - no quantity and no pickup keys. The same artifact
  (`docs/reference/tools/markets-8.json`) shows `send_to_processing` without
  `headCount`, although its handler requires a positive integer
  (`markets.ts`, ~line 1445). The committed artifact is consistent with this
  exclusion rule, and the rule is unchanged in the current source.
- Impact: a schema-constrained native caller cannot complete the central sale
  (`quantity` missing) or a head-count processor delivery (`headCount` missing),
  and cannot express pickup timing at all. Only callers that emit undeclared
  arguments (the dispatch validation schema is broader) can succeed.
- Fix: name the arguments in the tool descriptions (`quantity`, `pickupDay`,
  `schedulePickup`, `channel: processor`, `headCount`) or give `sell_product`
  and `send_to_processing` explicit closed `inputSchema`s that declare them, and
  add them to `REQUIRED_TOOL_ARGS` where mandatory. Regenerate
  `docs/reference/tools/` and add a schema-parity test for both tools.

## Medium

### SL-02. No pre-emptive reschedule or cancel of a booked processor pickup

- Status: **Still present** (prior M1 / registry SL-02).
- Evidence (**source-verified**): the only reschedule is the forced
  `dueOrdinal + 3` after a miss (`livestock.ts`, ~line 727). The sale tool books
  a pickup at sale time (`registry-livestock-sales.ts`, ~lines 1436-1455) and
  nothing mutates it afterwards; `get_herd_status` shows `processorPickupDue`
  but there is no action that consumes it. The lifecycle verb guide states
  pickup is "a scheduled receivable item ... not a work order"
  (`src/farmbench/tools/livestock/lifecycle-verbs.ts`, ~line 83).
- Impact: the agent can see a storm coming but cannot move the truck; its only
  lever is to gamble on the seeded draw or to have sold earlier.
- Fix: add a `manage_livestock` (or `manage_markets`) action
  `reschedule_pickup` / `cancel_pickup` keyed by scheduled item id, with a
  standing or fee consequence, slot-capacity re-check, and an enabling-tool
  hint on the pickup deadline and miss notice.

### SL-03. Pickup weather is inconsistent: the risk band peeks at exact future weather while the forecast tool omits the climate regime

- Status: **Partially resolved** (prior H1 / registry SL-03): the band now targets
  the future due day, but it still reads exact weather and the forecast does not
  match settlement.
- Evidence (**source-verified**): `herdStatus`
  (`src/farmbench/tools/registry/foundation.ts`, ~lines 348-371) calls
  `weatherForStateRead({ yearIndex: dueYearIndex, day: dueDay })` - the
  deterministic truth at any horizon, with no 7-day clamp - then derives
  `low|medium|high`. The Night outcome settles against the same regime-aware
  resolver (`livestock.ts`, ~lines 426-431 and 686-719). Meanwhile
  `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts`, ~lines
  497-560) calls `forecastWeatherWithConfidence(seed, targetDay, horizon,
  day)` with no field/climate/events options, so `forecastWeather`
  (`src/farmbench/engine/weather.ts`, ~lines 604-688) falls back to
  `dailyWeather(seed, targetDay)` with the neutral regime, and
  `resolveWeatherForDay` (`weather.ts`, ~lines 2052-2064) is the only path that
  applies `climate.regime` and heat-dome uplift. A pickup due next year also
  reads today's persisted regime, because `weatherForStateRead` passes
  `input.climate` unchanged for any `yearIndex`
  (`weather.ts#weatherForStateRead`, ~line 2125).
- Impact: the agent gets an oracle-quality band for a pickup months away while
  the forecast it can actually query is biased by the omitted regime. It can
  optimize against truth it is supposed to estimate, and cannot reconcile the
  two views.
- Fix: publish the band only through
  `forecastWeatherWithConfidence(seed, dueDay, horizon = dueDay - today,
  today, { climate: state.climate, yearIndex: dueYearIndex,
  climateCatalog })` when the horizon is <= 7, otherwise `unknown`, and show
  the p10/p50/p90 rain/heat used. Make `get_weather_forecast` pass the same
  climate (and `events`/`tick` for heat-dome uplift) so forecast, band and
  settlement share one weather authority.

### SL-08. The risk band is qualitative and the miss model's constants are uncalibrated and undisclosed

- Status: **Still present** (prior M2; absorbs the dead `CAPACITY` reason).
- Evidence (**source-verified**): `processorPickupOutcome`
  (`src/farmbench/engine/livestock-health.ts`, ~lines 404-470) hard-codes a 3%
  base miss, +4% welfare, +25% x severity, forced at 28 mm / 35 °C, a 15%
  welfare penalty and `10 + round(severity*10)` weather penalty. None of these
  is exported, calibrated or listed in a calibration band. The `CAPACITY`
  reason has no capacity input - it is the label when neither welfare nor
  weather is a reason - so a random base miss is reported as a capacity
  refusal. `herdStatus` publishes only `low|medium|high`, with no probability
  or expected penalty.
- Impact: an agent cannot compare "sell now" against "accept the pickup" in
  cents, and a `CAPACITY` notice points at a cause the system does not model
  (there is no capacity check on this path; see SL-10).
- Fix: export the constants from a dependency-free module, publish the miss
  probability and expected penalty (from the same formula) in
  `get_herd_status` and the sale result, add them to a calibration band, and
  rename the no-cause reason to `RANDOM` or wire real capacity into it.

### SL-09. Herd pickup state fields are declared, validated and read - but never written

- Status: **New** (remediation seam with no writer).
- Evidence (**source-verified**): `HerdState.pickupMisses`,
  `lastPickupYearIndex` and `lastPickupDay` exist in
  `src/farmbench/engine/state/herd-state.ts` (~lines 184-188) and are validated
  by `src/farmbench/engine/state/invariants-sensing-marketing-water.ts`
  (~lines 555-561). `get_herd_status` publishes
  `pickupMisses: herd.pickupMisses ?? null` (`foundation.ts`, ~line 589). A
  repo-wide search finds no writer: the Night miss path keeps a local counter
  (`livestock.ts`, ~lines 684, 721, 776-783) and applies processor reputation,
  but never patches the herd. `lastPickup*` has no reader either.
- Impact: the agent's pickup-history readout is permanently `null` even after
  several misses; the state seam and invariant imply a mechanic that does not
  exist.
- Fix: in the miss branch, patch the source herd (`sourceHerdId`) with
  `pickupMisses: (herd.pickupMisses ?? 0) + 1`; on successful settlement set
  `lastPickupYearIndex/Day` and reset `pickupMisses`. Alternatively delete the
  fields, the invariant and the readout key so the surface does not claim them.

### SL-10. Processor slot capacity is not enforced when a product pickup is booked or rescheduled

- Status: **New**.
- Evidence (**source-verified**): `send_to_processing` resolves
  `processorDeliverySlots` and persists `withProcessorSlotBooking`
  (`src/farmbench/tools/registry/markets.ts`, ~lines 1587-1609 and 1944).
  `sellLivestockProduct` books its pickup with `processorPickupFromSale`
  (`registry-livestock-sales.ts`, ~lines 1436-1455) with no slot read and no
  booking write. The +3-day reschedule in `livestock.ts` (~line 727) also
  bypasses capacity, so a missed truck can be pushed onto an already full day.
  `processorPickupOutcome` itself takes no capacity input.
- Impact: the advertised processor capacity is authoritative on one outlet and
  absent on the main product-sale outlet; the agent can overbook, and the
  reported `processor_queue` capacity does not reflect product pickups.
- Fix: in the sale path, call `processorCapacityForState` +
  `processorCapacityGate` for `effectivePickupDay`, persist
  `withProcessorSlotBooking` (and release it on cancel), and re-check capacity
  when rescheduling a missed pickup. Pass the remaining capacity into
  `processorPickupOutcome` if `CAPACITY` is to remain a real reason.

### SL-11. The audit counterfactual for this lens is a one-day herd-health proxy shared by twelve lenses

- Status: **New** (the prompt's "sale counterfactual present" is technically
  true but not a sale-logistics test).
- Evidence (**source-verified** + **committed-artifact**): the spec at
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` (~lines 1081-1087)
  uses `herdLens`, whose transform only patches `healthPct`, `valueCents` and
  `feedReserveValueCents` on the first herd (`herdTransform`, ~lines 336-345,
  `HEALTHY`/`WEAK` at ~lines 762-771). No `steps`, no `horizonDays`, so
  `runLensCounterfactual` (`src/farmbench/runner/scenario-library.ts`, ~lines
  896-936) runs the default one day. The arm labels are `delivered`/`delayed`
  but nothing in the transform reads a pickup, weather or scheduled item. In
  `docs/reference/scripted-year-baseline.json` (~lines 835-843) its
  `deltaCents: 418333` and both hashes are identical to
  `thermal-index-early-warning-farmer` and ten other herd lenses; the `proxy`
  flag is not set (unlike the flower proxies, e.g. ~lines 1552-1560).
- Impact: the published counterfactual for this lens is evidence for herd
  health, not for weather-driven sale logistics, and it duplicates other
  lenses byte for byte. It would pass even if pickup logistics were dead.
- Fix: make the lens exercise the mechanic - set `steps` that sell a product
  with `schedulePickup: true` on a storm day versus a clear day (or patch
  `state.scheduled` with a due processing item) and use a horizon covering the
  pickup, or set `proxy: true` and rename the seam/arms so the claim matches
  the priced proxy.

### SL-12. Pickup risk is confined to `get_herd_status`; the observation field is dead and no alert precedes a pickup

- Status: **New**.
- Evidence (**source-verified**): `HerdObservation.processorPickupRisk` is
  declared in `src/farmbench/engine/observe.ts` (~line 1448) but no builder sets
  it (`observe-views.ts` has no pickup reference; only `foundation.ts` computes
  it) and `HerdDetailView` (~lines 1634-1660) does not include it. There is no
  pickup alert in `observe-alerts.ts`, and the `get_herd_status` description
  (`foundation.ts`, ~line 141) does not mention `processorPickupRisk` or
  `processorPickupDue`. `processorPickupDue` also omits `amountCents`. The
  scheduled pickup does appear in the generic deadlines list
  (`scheduledDeadline`, `observe-alerts.ts`, ~lines 546-572) with its amount,
  but with no enabling tool.
- Impact: an agent reading the primary observation sees no pickup risk; it must
  know to call `get_herd_status` and must guess that the fields exist. Nothing
  warns it in the days before a pickup.
- Fix: populate `processorPickupRisk`/`processorPickupDue` from the same helper
  in the observation builder, add `amountCents` and expected penalty, emit a
  `PROCESSOR_PICKUP_DUE` alert 1-3 days ahead with the enabling tool, and name
  the fields in the `get_herd_status` description.

### SL-18. The processor pickup channel is economically dominated for product sales

- Status: **New**.
- Evidence (**source-verified**): `schedulePickup` is opt-in
  (`registry-livestock-sales.ts`, ~lines 551-553) and does not change the sale
  price; the only difference is that proceeds go to `receivables` instead of
  `cash` (~line 1489) and the amount becomes subject to a weather miss
  (SL-01/SL-02). The head-removal block runs only when a pickup was booked
  (~line 1458), so a cull-product sale without a pickup removes no live head,
  while one with a pickup removes head and books only the product revenue
  against the removed book value (~lines 1487-1497). Certification's
  `processorOutlet` flag is true for every non-milk product regardless of pickup
  (~lines 928-930), and milk's processor outlet default does not require a
  pickup booking either.
- Impact: a profit-maximizing agent never books a pickup, so the weather-pickup
  mechanic is never exercised; the "sale logistics edge" is a strictly worse
  option with no compensating premium.
- Fix: price a processor-channel premium (or a spot-channel discount) that
  reflects carcass grading and guaranteed placement, or require the pickup for
  products that must be inspected, so timing the pickup is a real trade.

## Low

### SL-04. `pickupDay` is validated as day-of-year only and has no upper bound

- Status: **Still present** (prior registry SL-04).
- Evidence (**source-verified**): `sellLivestockProduct` rejects
  `pickupDay < state.clock.day` (`registry-livestock-sales.ts`, ~lines 554-565)
  and `send_to_processing` does the same (`markets.ts`, ~lines 1451-1458),
  ignoring the year. `processorPickupFromSale`
  (`livestock-processing.ts`, ~lines 489-521) does the year rollover
  correctly, but a next-year day 20 must be passed as 385 from day 350, and any
  safe integer (e.g. 100000) is accepted.
- Impact: an agent planning a pickup across the year boundary either gets a
  spurious validation error or must encode day-of-year + 365.
- Fix: accept `pickupYearIndex`/`pickupOrdinal` (or a relative `pickupInDays`)
  and bound it to the current or next crop year; keep `pickupDay` as a
  same-year shorthand.

### SL-05. Sale arguments admitted by dispatch are silently ignored

- Status: **Still present**, wider than reported (prior registry SL-05).
- Evidence (**source-verified**): `sellLivestockProduct` never reads `weight`
  or `weightKg` (only comments mention weight), never reads `lotId`/
  `inventoryLotId`, ignores non-processor `channel` values for non-honey
  products (`saleChannel` is `''` unless `schedulePickup`), ignores
  `pickupDay` when `schedulePickup` is false, and validates `head`/`headCount`
  but removes no head unless a pickup is booked (the removal block at ~line
  1458 is pickup-gated). Its `ignoredCallerArgs` list (~lines 487-515) echoes
  only a fixed set of quality/standing keys, not these. The keys are accepted
  at dispatch through `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts`,
  ~line 1199).
- Impact: a caller can believe it sold a specific lot or weight, while the
  handler sells another lot and derives weight from state.
- Fix: add `weight`, `weightKg`, `lotId`, `inventoryLotId`, `pickupDay` and
  non-processor `channel` to the echoed `ignoredCallerArgs`, or honour them
  (`lotId` for lot-scoped sales) and document the choice.

### SL-06. Repeated misses compound the same penalty with no cap or disclosure

- Status: **Still present** (prior registry SL-06).
- Evidence (**source-verified**): each miss multiplies the remaining
  `amountCents` by `1 - penaltyPct/100` (`livestock.ts`, ~lines 723-726), so a
  heat wave can chain several 10-20% cuts; the only cap is `Math.max(0, ...)`.
  Processor reputation is separately capped at -6 per Night (~line 781).
- Impact: the agent cannot see a worst-case loss, and the effective discount is
  path-dependent on the seeded draw.
- Fix: publish the cumulative cut in the notice/data and cap it (e.g. one
  penalty per scheduled item, or a floor share), or extend the reschedule by
  the remaining severe-weather days instead of re-rolling the full penalty.

### SL-13. Forced-miss ceilings are unpublished

- Status: **Still present** (prior L1).
- Evidence (**source-verified**): 28 mm rain / 35 °C live only inside
  `processorPickupOutcome` (`livestock-health.ts`, ~line 431); neither the
  `get_herd_status` description nor the livestock guide names them. No
  calibration entry exists.
- Fix: export the ceilings and publish them in the herd guide and the risk-band
  data (with the severity formula).

### SL-14. The reschedule is a fixed three days regardless of the weather

- Status: **Still present** (prior L2).
- Evidence (**source-verified**): `rescheduledOrdinal = dueOrdinal + 3`
  (`livestock.ts`, ~line 727). Nothing checks whether the next days are still
  above the forced-miss ceiling, so a multi-day storm can chain misses.
- Fix: extend by the remaining severe-weather days (bounded), or let the agent
  choose the new day through SL-02's reschedule action.

### SL-15. `MOVEMENT_RECORD_CAP` is a dead duplicate of `HERD_MOVEMENT_CAP`

- Status: **New**.
- Evidence (**source-verified**): `src/farmbench/engine/livestock-cohorts.ts`
  (~line 71) exports `MOVEMENT_RECORD_CAP = 256` with a comment saying it
  mirrors `HERD_MOVEMENT_CAP`; the actual authority is
  `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (~line 57),
  and a repo-wide search finds no consumer of `MOVEMENT_RECORD_CAP`.
- Impact: two constants can drift, and the unused one advertises a cap that is
  not enforced from it.
- Fix: delete `MOVEMENT_RECORD_CAP` or import `HERD_MOVEMENT_CAP` where the
  cohort code needs the cap (mind the module boundary).

### SL-17. `get_weather_forecast` returns nothing on day 365

- Status: **New**.
- Evidence (**source-verified**): `availableDays = Math.min(days, 365 -
  state.clock.day)` (`src/farmbench/tools/registry/observe.ts`, ~line 525), so
  on day 365 the loop produces zero forecasts even though `days >= 1` is
  accepted. `forecastWeather` only accepts target days 1-365
  (`weather.ts`, ~lines 611-619), so there is no rollover into the next year.
- Impact: the last day of the season - exactly when a year-crossing pickup is
  booked - has no forecast to consult.
- Fix: return the requested forecast for the new year (resolving the target day
  modulo 365 with a year index) or return an explicit
  `FORECAST_YEAR_END` code instead of an empty success.

## Checked and working

- `processorPickupOutcome` is deterministic, bounded and weather-driven: severity
  `min(1, max((precip-8)/20, (tMax-32)/8))`, seeded `uniform` keyed by
  seed/day/year/phase/item, forced at the ceilings (**source-verified**).
- The Night miss settlement runs before `settleDueProcessing` in the same Night
  tick (canonical order: livestock before markets,
  `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`), so the reduced amount
  is what gets collected (**source-verified**).
- The +3-day reschedule converts through absolute ordinals and rolls the year
  boundary correctly (`livestock.ts`, ~lines 727, 742-743) (**source-verified**).
- `sellLivestockProduct` is a registered `sell_product` mutation in the markets
  domain (M/A/E), behind `livestockSaleGate`, and removes inventory, posts the
  ledger, and removes live head when a pickup is booked (**source-verified**).
- The sale gate covers standstill, quarantine, withdrawal, clinical sickness,
  deadstock, certificate and traceability refusals with enabling tools
  (`src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`)
  (**source-verified**).
- Processor capacity and slot booking are live for `send_to_processing`
  (`processorDeliverySlots`, `withProcessorSlotBooking`) (**source-verified**).
- `get_weather_forecast` publishes 1-7 day bands and a premium detail tier
  (`observe.ts`, ~lines 497-620) (**source-verified**).
- Scheduled processing items appear in the observation deadlines with amount
  and days-until (`scheduledDeadline`, `observe-alerts.ts`, ~lines 546-572)
  (**source-verified**).
