# Findings and fixes - co-op patronage, equity, capital calls and failure

**Verdict: PARTIALLY READY.** The core value loop is live and settles real money, equity, NAV and
standing through the public tool surface. The documented day-365 patronage settlement cannot pay,
the delivery-booking seam is inconsistent with the receiving capacity it books against, and the
failed/departed membership state is not enforced.

Evidence labels: **source-verified** = file/symbol + live-caller chain read in this checkout;
**runtime-probed** = executed here on seed `1` through the public dispatcher (no provider, no test
suite; scripts and raw output in [08-settlement-and-evidence.md](08-settlement-and-evidence.md)).
Line numbers are from this checkout.

## High

### CP-01 [High] `deliver_to_coop` double-counts a delivery booking and uses a different capacity authority than `schedule_delivery`

- **Where:** `src/farmbench/tools/registry/community.ts:631-663` (`deliver_to_coop`:
  `coopBookings` filter, `bookedCoopBu`, `if (bookedCoopBu + bushels > capacityBu)`), with
  `capacityBu` from `catalog.markets.channels` (`:631-634`) = `4000`
  (`src/farmbench/catalog/data/markets/markets.json:43-61`). The booking is written by
  `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` at `:717-727` and capacity-gated at
  `:676-693` through `receivingCapacityBu` (`logistics.ts:133-142`) = `6000`
  (`src/farmbench/catalog/data/grain-handling/receiving.json:16-19`).
- **Live chain:** `schedule_delivery` -> `scheduleHaulBooking` -> scheduled `delivery` row
  (`rankedBuyerId: 'coop_contract'`, `quantity`) -> `deliver_to_coop` reads the same row back into
  `bookedCoopBu` and adds the delivery again.
- **Evidence:** runtime-probed with a staged 3,000-bu booking (the exact shape the booking writes):
  2,500-bu delivery -> `SLOT_FULL {booked:3000, bushels:2500, capacityBu:4000}`. `schedule_delivery`
  reported `capacityBu: 6000` for the same buyer.
- **Impact:** booking capacity as instructed blocks the delivery it was booked for; a booking above
  4,000 locks the day out entirely.
- **Fix:** use one capacity authority (`receivingCapacityBu(catalog, 'coop_contract')`) and count
  only *other* bookings: resolve the matching booking first and check
  `bookedOtherBu + bushels <= capacityBu`. Add a dispatcher regression test "book B, deliver B".

## Medium

### CP-02 [Medium] A partial co-op delivery consumes the whole booking

- **Where:** `community.ts:660-663` (`booking = coopBookings.find(quantity >= bushels)`),
  `:805-808` (`scheduled.filter(item => item.id !== booking.id)`).
- **Evidence:** runtime-probed: 1,000-bu delivery cleared a 3,000-bu booking
  (`bookingCleared: DEL-PROBE-1`), leaving `scheduled-after: []`.
- **Impact:** 2,000 bu of reserved capacity silently vanish; the delivery-miss marker is only
  reduced by `clearanceBu`.
- **Fix:** decrement `booking.quantity` by the delivered bushels and delete only at zero (and drop
  the matching miss marker by the same amount).

### CP-03 [Medium] The documented day-365 patronage distribution can never pay

- **Where:** `src/farmbench/engine/finance/transfers-night.ts:62-176` (`patronageNight`,
  `eligible = delivered - patronized` at `:81-85`), called from
  `src/farmbench/engine/finance-system.ts:169`; the only writer of the two fields is
  `community.ts:820-823` (both incremented by the same `conformingBushels`).
- **Evidence:** source-verified caller inventory; runtime-probed `delivered: 100, patronized: 100`
  after a delivery.
- **Impact:** the day-365 event is a no-op for tool-driven volume; only
  `lastPatronageYearIndex` changes. The day-365 audit reordering exists for a settlement that
  never happens.
- **Fix:** choose one authority - (a) keep delivery payment, delete the year-end paying branch and
  update `lat.md/finance.md`/`finance-night.md`, or (b) stop marking bushels patronized at delivery
  and settle the remainder at year end. If both are wanted, add an explicit `advancedBushels` field.

### CP-04 [Medium] Failed or departed membership is not enforced

- **Where:** `src/farmbench/engine/coop-system.ts:630-717` writes `failedYearIndex` (`:701`) - no
  reader anywhere in `src/`; `settleDueCoopCapitalCalls` only checks `coop !== undefined`
  (`:514-515`); `deliver_to_coop` checks only `coop === undefined` (`community.ts:553-560`);
  `leave_coop` keeps the co-op object with zero shares (`finance.ts:2567-2584`).
- **Evidence:** runtime-probed: after a failure write-down (`failedYearIndex: 0, shares: 0`),
  `deliver_to_coop -> OK` (equity 250), `schedule_coop_capital_call -> OK` (25c),
  `coop_capital_call -> OK` (equity 275). After `leave_coop` (shares 0, cooldown 30): delivery `OK`
  (equity 250), while `join_coop` returns `COOP_REJOIN_COOLDOWN`.
- **Impact:** failure and departure have no lasting consequence on the co-op's cash flows; a
  member can keep earning patronage during the rejoin cooldown and after a declared failure.
- **Fix:** gate the mutating tools on a live membership (`membershipShares > 0`, no uncleared
  `failedYearIndex`), cancel scheduled calls on failure/departure, and expose the status on reads.

### CP-05 [Medium] "One authoritative call per crop year" is not enforced

- **Where:** `finance.ts:2384-2488` (`schedule_coop_capital_call` refuses only an *outstanding*
  call, `:2441-2459`), `coop-system.ts:119-145` (engine producer checks only the application key and
  a scheduled row), `coop-system.ts:502-627` (settlement removes the row and writes no year marker).
- **Doc:** `lat.md/finance.md#Credit and debt` claims a second call for the year is refused.
- **Evidence:** runtime-probed: three schedule+pay cycles in one year all `OK`; equity
  `100,000 -> 110,000 -> 121,000 -> 133,100`, cash `9,900,000 -> 9,866,900`.
- **Impact:** the 10%-of-equity annual cap can be repeated arbitrarily; the engine's day-30 call can
  also stack after an early tool-paid one.
- **Fix:** write `coop_call_paid:<year>` at settlement and refuse in both the tool and
  `scheduleEngineCoopCapitalCall` when present.

### CP-06 [Medium] The co-op market channel advertises `sell_spot`, which pays neither the co-op premium nor patronage

- **Where:** `src/farmbench/tools/registry/quotes.ts:355-356` (`get_market_channels`:
  `channel_type === 'direct' ? 'sell_direct' : 'sell_spot'`), `markets-tool-sell-spot.ts:458-463`
  (settles the standing-adjusted spot quote only), `community.ts:682-691` (co-op premium paid only
  by `deliver_to_coop`), `logistics.ts:498-506` (ranked board shows the co-op premium).
- **Evidence:** source-verified; `coop_contract` is `channel_type: "coop"`
  (`markets.json:43-61`).
- **Impact:** an agent following the channel readout sells to the co-op without patronage or the
  advertised 2% premium.
- **Fix:** map `coop` channels to `deliver_to_coop` in the readout, and either pay the channel
  premium in `sell_spot` for that destination or exclude the co-op from the spot ranking.

### CP-07 [Medium] Observation co-op hints point at the wrong tool in three member states

- **Where:** `src/farmbench/engine/observe.ts:4536-4557`.
- **Evidence:** source-verified: during cooldown it recommends `join_coop` (refused with
  `COOP_REJOIN_COOLDOWN`); with a scheduled call it recommends `schedule_coop_capital_call`
  (returns `CALL_ALREADY_SCHEDULED`); `defaulted` is any historical `coop_call_default:` marker and
  those markers survive `pay_coop_call` (`tests/unit/engine/coop-call-default-debt.test.ts:212-213`
  expects `NO_DEFAULT` after payment).
- **Fix:** derive `defaulted` from `coopDefaultExposure(state).debtCents > 0`; recommend
  `coop_capital_call` for an outstanding affordable call; during cooldown recommend a read or
  waiting, not `join_coop`.

### CP-08 [Medium] The equity half of patronage is booked to income (taxed at receipt) and the observation's "taxable income" is lifetime

- **Where:** `community.ts:771-789` and `transfers-night.ts:135-154` credit `coop_patronage`;
  `src/farmbench/engine/tax.ts:115-122` includes `coop_patronage` in `TAX_INCOME_ACCOUNTS`, read by
  `taxYearIncomeCents` (`tax.ts:130-146`). `observe-views.ts:1827` reports
  `taxableIncomeIncludingPatronageCents` (all-time account balance, `transfers-night.ts:43-59`).
- **Evidence:** runtime-probed `coop_patronage` balance `500` after a 250/250 split.
- **Impact:** a member is taxed on the full allocation while receiving only half in cash, and the
  observation number is not the year's taxable income.
- **Fix:** if cash-only taxation is intended, credit the equity leg to a non-income account;
  otherwise document that both qualified allocations are taxable on receipt. Make the observation
  year-scoped with `taxYearIncomeCents(state)`.

### CP-09 [Medium] No surface exposes remaining patronage due

- **Where:** `src/farmbench/engine/state/types.ts:245-248` (`deliveredBushels`,
  `patronizedBushels`); `observe.ts:4575-4578` publishes `retainedMarginCents =
  deliveredBushels x 5c`, which includes already-paid bushels; `observe.ts:2417-2423` documents
  "patronage due" but carries no due field.
- **Evidence:** source-verified; runtime-probed `retainedMarginCents` equals total delivered
  patronage, not a remaining amount.
- **Fix:** publish `patronageDueCents = max(0, delivered - patronized) x
  COOP_PATRONAGE_CENTS_PER_BU` and the two bushel fields; rename or remove
  `retainedMarginCents`.

## Low

### CP-10 [Low] `get_coop_equity` promises `ignoredArgs` for arguments its schema rejects
`finance.ts:2088-2095`; runtime-probed `VALIDATION_ERROR` ("must NOT have additional properties")
for `equityCents`/`haircutPct`. **Fix:** declare the keys (and echo them) or delete the promise and
dead echo branch.

### CP-11 [Low] `record_coop_failure` silently ignores its advertised `yearIndex`
`finance.ts:2500` takes no args; the fallback table advertises `yearIndex`/`year_index`.
Runtime-probed: `{yearIndex:7}` -> `OK {key:"coop_failure:0", yearIndex:0}` with no `ignoredArgs`.
**Fix:** validate it against the clock or remove it from the schema.

### CP-12 [Low] The unpaid-check exposure leg has no writer
`coop-system.ts:648` reads `funds["coop_unpaid_check_<year>"]`; repo-wide grep finds no writer, so
the notice always says `unpaid checks 0c`. **Fix:** book the exposed receivable from unpaid co-op
deliveries, or drop the leg from `coopFailureExposure` and the notice.

### CP-13 [Low] NAV basis label and haircut authority disagree
`NAV_BUCKET_BASES.coopEquity = 'par'` (`scoring.ts:135`), `RAW/FORCED ... coop = 1`
(`:1065,:1097`), while `coopEquityValueCents` applies 15% before the bucket (`:305`). A future
non-1 table value would double-haircut. **Fix:** label `'basis'`, keep one haircut authority,
update `lat.md/glossary.md`.

### CP-14 [Low] Observation `communityTermsMultiplier` is the all-neighbour average
`observe.ts:4571` -> `community.ts:1774-1776` `averageCommunityStanding`, while the label claims
co-op buyer terms. **Fix:** pass the `neighbour-coop` standing.

### CP-15 [Low] `get_coop_status.capitalCallCents` is cumulative paid, not outstanding
`coop-system.ts:610`, `finance.ts:2362`, `observe.ts:1560`. **Fix:** include the outstanding
scheduled call rows.

### CP-16 [Low] `deliver_to_coop` cannot be dry-run previewed
`DRY_RUN_DOMAINS` (`input-schema-fallbacks.ts:328-340`) excludes `community`. **Fix:** add the
domain or a read-only delivery quote.

### CP-17 [Low] The nightly `COOP_STATUS` notice is notice-only churn
`src/farmbench/engine/finance/compliance-night.ts:271-286`; no state change, no enabling tool, no
pruning (365 inert notices per member-year). **Fix:** remove it or emit it only on an actual change.

### CP-18 [Low] Co-op reads return OK zeros without membership
`get_coop_status`/`get_coop_equity` (`observe.ts:1539`, `finance.ts:2083`) omit `enablingTool:
join_coop`, unlike `deliver_to_coop` (`community.ts:553-560`). **Fix:** add the hint and the share
cost.

### CP-19 [Low] The engine capital call is day-30-only
`coop-system.ts:125`; a member joining later gets no engine call that year. **Fix:** issue on the
first eligible Night with no year marker, or document it.

### CP-20 [Low] `coop_capital_call` pays any outstanding call regardless of due date
`finance.ts:2249-2255` ignores `dueDay`. **Fix:** document early payment or require `prepay:true`.

### CP-21 [Low] Failure is agent-declarable without evidence
`finance.ts:2494-2526` files the event with no trigger check; it is the only same-year failure path on a solvent farm. **Fix:** require a persisted trigger or rename/document it as an operator action.

### CP-22 [Low] Doc misattributes the co-op tool surface
`lat.md/community-welfare.md#Cooperatives` says `communityToolEntries` registers it; 7 tools are in
`finance.ts`, 1 in `observe.ts`, 1 in `community.ts`. **Fix:** correct the doc.

### CP-23 [Low] Dead co-op exports: `diversifiedObservationBlock` / `coopOpportunityRelevance`
`src/farmbench/engine/coop-system.ts:819` and `:824` are exported but have no caller in `src/`
(`BASELINE_OPPORTUNITY_RELEVANCE`, `:726`, is used only by them). **Fix:** wire the block into the
observation if it is meant to be the diversified summary, or delete the three exports and let the
unused-export ratchet shrink.

## Verified working

- **source-verified** `patronageSplitCents`/`PATRONAGE_CASH_PCT` are shared by the delivery and Night paths; the split sums exactly (odd cent to cash).
- **source-verified** `coopEquityValueCents` is the single NAV pricer for co-op equity in holding and forced bases.
- **runtime-probed** Delivery posts grain cash plus a 250/250 patronage split and moves the NAV bucket by 85% of the equity leg.
- **runtime-probed** A capital call moves 10,000c cash into equity, NAV -1,500 (the haircut).
- **runtime-probed** A failure write-down zeroes `coop_equity`, the state equity and the NAV bucket, and docks standing.
- **source-verified** `patronageNight` is wired into the Night composer in the documented slot and is moved before the tax audit on day 365.
- **runtime-probed** Caller price/premium arguments are rejected or echoed; the engine quote is used.
- **runtime-probed** All nine co-op tools are admitted by the dispatcher in their phases.
