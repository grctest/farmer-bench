# Findings and fixes - `npc-orchard`

Evidence classes: **source-verified** (current source), **committed-artifact** (catalog JSON, committed tests/artifacts - dated evidence), **runtime-probed** (none in this audit), **historical** (prior reports / e2e spec comments).

Fixed audit configuration: seed `audit-npc-orchard-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No tests or check chain were run and no live model provider was called. Runtime behaviour is not re-probed.

Counts: **5 High, 6 Medium, 3 Low** open (14 total).

---

## Resolved prior findings (verified in current source; not re-reported)

- **NO-01/NO-02/NO-03 - resolved.** The dead farm-NAV lever and unwired runner helpers are now wired: `src/farmbench/engine/scoring.ts#scoreFarmRun` calls `npcCapacityNavAdjustmentCents` and returns the unchanged breakdown when no arena exists, and `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`. What these wired paths *do* is audited under NO-07..NO-10.
- **NO-04 - resolved.** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` now maps every catalog competitor and `competitorArenaSummary` publishes per-owner booked units; `src/farmbench/engine/facade.ts#createRun` installs the arena at run open and `createCompetitorSystem` is in the canonical tick set. (The pooled slot row still carries one rotating `ownerId` - NO-13 - and the per-owner units exist only in the summary.)

---

## High

### NO-05 - Two arena models coexist; no fixed-seed replay proof

- **Evidence class:** source-verified (+ committed tests, not run).
- **Evidence:** `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` is the live tick mover (installed by `createCompetitorSystem`). `src/farmbench/runner/competitors.ts#advanceCompetitorArena` is a second model with different return math (base `DAILY_RETURN_BPS` + price-strength volatility, no custom-work/capacity/jitter terms) and **no production caller** - only the validity barrel `src/farmbench/validity/competitors.ts` and tests import it. `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` still names `advanceCompetitorArena` as the thing that "advances NPC farms", which is not what the tick runs. No fixed-seed replay was authorised, so the two paths were never compared at runtime.
- **Impact:** a test or reader can believe the runner arena is the authority when the engine tick is; the two produce different NAV paths from the same opening, so "same seed yields the same rival" is true only at opening.
- **Fix:** in `src/farmbench/runner/competitors.ts`, delete the duplicated opening/advance model and re-export `createCompetitorArenaState`/`advanceCompetitorArenaState` adapters (or keep one pure projection that calls them); update `lat.md/runner-internals.md` to name the engine symbols; add one fixed-seed test asserting runner-preview NAV equals engine-tick NAV for the same completed clock.
- **Regression:** positive - on seed `audit-npc-orchard-2026`, opening and day-30 NAV from the runner preview equal the engine arena; negative - no second `advance*` implementation is exported from the runner/validity barrels (a call to the removed name fails to compile).

### NO-07 - Pooled NPC elevator demand saturates every shared slot

- **Evidence class:** source-verified (arithmetic) + committed-artifact (tests) + historical (e2e spec comment).
- **Evidence:** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sets `bookedUnits = min(ELEVATOR_DAILY_CAPACITY_UNITS, Σ competitorBookedUnits)`. With the bundled catalog that is `min(5000, 1750+1000+2750+500) = 5000`; without `npc-orchard` it is still 5000. `src/farmbench/tools/registry/logistics.ts#schedule_delivery` and `#scheduleHaulBooking` subtract `competitorQueueBuForDay(state, day)` from `receivingCapacityBu(...)`; the `spot_elevator`/`elevator` band is 5,000 bu/day (`src/farmbench/catalog/data/grain-handling/receiving.json`), so any positive booking in the 7-day window returns `SLOT_FULL`. The same NPC queue is subtracted from every destination band (`processor` 8,000, `coop_contract` 6,000, `feed_mill` 6,000, `food_hub` 4,000, `direct_csa` 2,000) although `elevatorSlots` models one `elevatorId` (`central-iowa-shared-arena`). Committed tests expect 100 bu and 2,500 bu bookings to succeed while `tests/standing-pricing.test.ts` asserts `bookedUnits === 5000`; those expectations cannot all hold (tests not run).
- **Impact:** the primary grain delivery channel is unusable within the current window for every run; two buyer bands are unusable outright; `npc-orchard`'s 1,000 units are entirely phantom because the cap binds without it; every day emits seven full-slot alerts from `src/farmbench/engine/observe-alerts.ts` (`elevatorAlerts`).
- **Fix:** in `src/farmbench/engine/competitor-arena.ts#elevatorSlots` stop collapsing owners into one capped pool. Either (a) keep a per-owner booked figure and cap the NPC aggregate at a fraction of capacity that reserves farm headroom, or (b) model per-buyer queues keyed by the receiving band and subtract only the NPCs that actually deliver there. In `src/farmbench/tools/registry/logistics.ts` key the NPC charge to `canonicalDeliveryDest(dest)` and the slot `elevatorId`, not to every destination.
- **Regression:** positive - with the default catalog, `schedule_delivery` for 100 bu to `spot_elevator` succeeds and `withFarmSlotReservation` mirrors it; negative - per-slot `bookedUnits` never reaches `capacityUnits` from the NPC total alone, and removing any one competitor (orchard included) changes the pooled booked figure.

### NO-08 - Contractor and labour arena shares are display-only; the source label lies

- **Evidence class:** source-verified.
- **Evidence:** `shareArenaCapacity` (`src/farmbench/runner/competitors.ts`) is called only from `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (grep of `src/farmbench`). The real contractor paths - `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` -> `src/farmbench/engine/contractor-capacity.ts#bookContractor` -> `contractorAdjustedRemainingPct` - derive NPC demand from the separate seeded `contractorBookedShare` bell curve and never read the arena. `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` books with a hard-coded `seed: 'farmbench'`. `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` prints `contractorSource: 'npc_arena'` whenever arena rows exist, while every capacity number it prints comes from `contractorWeekQuote` (seeded regional market). `get_competitors` multiplies its remaining capacity by the farm share (45.45% with base 100), so the two tools disagree for the same service/week. `state.contractorCapacityPct` is read by `src/farmbench/engine/shop.ts#replacementPoolCrewDays` and `src/farmbench/engine/market-system.ts` but is never written by any engine path.
- **Impact:** NPC contractor demand does not reduce the agent's real booking capacity; the agent is shown two different remaining-capacity numbers and a source label that is not the source; `npc-orchard`'s 20% is purely cosmetic.
- **Fix:** choose one authority in `src/farmbench/engine/contractor-capacity.ts` (e.g. extend `ContractorCapacityContext` with an arena-derived booked-share and apply it inside `contractorAdjustedRemainingPct`), and make `competitorsTool`, `sharedMarketReport` and `hire-contractor.ts` call it; delete the duplicated `contractorSharePct` multiplication in `advanced-systems.ts` or the `npc_arena` label in `foundation.ts`.
- **Regression:** positive - with the arena present, `hire_contractor` quotes the same remaining capacity as `get_competitors` for the same service/week, and the quote is lower than with an empty arena; negative - with no arena both tools return the seeded-market quote unchanged.

### NO-09 - Shared-market clearing and basis are display-only

- **Evidence class:** source-verified.
- **Evidence:** `clearSharedMarket` (`src/farmbench/runner/competitors.ts`) is called only from `advanced-systems.ts#competitorsTool`. No market system, settlement path or buyer-terms helper reads `state.competitors` (grep of `src/farmbench` shows only observation, scoring, logistics slots, invariants and the three competitor tools). Basis in a real sale comes from `src/farmbench/engine/buyer-standing.ts` and channel terms (`deriveBuyerTerms` in logistics). In `competitorsTool` the 7-slot capacity total `summary.elevatorCapacityUnits` (35,000) is passed as `elevatorCapacityBu`, i.e. a week total used as one-day capacity, and `basePriceCents` is 0 when no bushel lot exists.
- **Impact:** NPC acres and supply never move the basis the agent is paid; `npc-orchard`'s 180 acres affect only a number printed by `get_competitors` (22 bu/day at most, and no rounded basis change at base 500c / 10,000 bu farm supply); the clearing readout mixes a weekly capacity with a daily supply.
- **Fix:** either feed the clearing basis into `src/farmbench/engine/market-system.ts` (one authority, with NPC supply persisted per day) or mark `sharedMarketClearing` as a projection in `src/farmbench/runner/competitors.ts#clearSharedMarket` and remove the basis wording from the tool; in `advanced-systems.ts#competitorsTool` pass per-day capacity (`elevatorCapacityUnits / ELEVATOR_SLOT_DAYS`).
- **Regression:** positive - changing a competitor's acreage changes the basis quoted by the live elevator path; negative - a run with no bushel lots returns `basePriceCents: 0` and no fabricated basis, and the clearing's elevator capacity equals one day's band.

### NO-17 - NPC NAV has no downside path, so relative NAV is not an economic comparison (economic)

- **Evidence class:** source-verified (arithmetic) + committed-artifact (baseline artifact).
- **Evidence:** `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` computes `returnBps = daily(2..5) + customWorkBps(0..20) + capacityBps(0..20) + phaseNoise(-2..2)`. For every bundled row the minimum is positive (orchard 12, hansen 19, willow 7, prairie 30 bps/day), so every NPC NAV compounds upward every day with no cost, weather, or market risk. The runner model by contrast can return negative bps for negative price strength. The committed scripted-year baseline records the farm at 35,110,638c opening and 7.6M-18.5M cents terminal on seeds 2-3.
- **Impact:** relative NAV is guaranteed to show the farm below all four NPCs at open (35.1M vs 52M-780M cents) and widening; it cannot discriminate skill, and the orchard's "competitor" NAV is a no-risk index. This is a meaningful economic result: the entity is not a calibrated competitor.
- **Fix:** in `advanceCompetitorArenaState`, replace the additive always-positive table with a bounded, seeded market-return term that can be negative (correlated with the same market state the farm sees, but never reading farm private state), keep NAV floored at zero, and register the band in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`; or rename the row to a monotone index and stop presenting it as a competitor.
- **Regression:** positive - over a fixed seed the NPC NAV series has at least one down day and stays within a registered annual band; negative - a zero-strength/closed arena still moves by exactly the published base return.

## Medium

### NO-06 - Capacity magnitudes are provisional

- **Evidence class:** committed-artifact.
- **Evidence:** `competitors.json` rows carry `provenance: {source: "estimate", confidence: "low"}`; `DAILY_RETURN_BPS` (2/3/5) and `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` (20) are literal constants with no register entry. The calibration bands `competitor-average-nav-per-acre` (500,000-1,000,000 c/ac) and `competitor-average-contractor-capacity` (15-55%) exist in `src/farmbench/validity/calibration-bands-late.ts` but are wide/low-confidence; the current catalog sits at 708,500 c/ac and 30% average.
- **Impact:** the orchard's 20% share, 180 ac and 3 bps/day are plausible but uncalibrated; economic conclusions cannot be drawn from them.
- **Fix:** register each constant in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and narrow the two calibration bands against `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS`.
- **Regression:** positive - a changed `contractor_capacity_pct` moves a registered band in the same direction; negative - an absent band leaves the published value unchanged.

### NO-10 - NAV adjustment is a constant rescale booked into `environmentalQuality`

- **Evidence class:** source-verified (arithmetic).
- **Evidence:** `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` computes `-round(navTotal * round(occupancy*20) / 10000)` from `arena.elevatorSlots`. Occupancy is always 1 (NO-07), so it is exactly -20 bps of every basis. `withNpcCapacityAdjustment` adds the amount to the `environmentalQuality` bucket and the total. `lat.md/architecture.md#Run lifecycle#Run scoring` documents the fold, but `ENVIRONMENTAL_QUALITY_PRODUCERS` has no entry for it and `environmentalQualityBreakdown` never produces it, so the producer registry is incomplete. `computeNav`/`navFor` do not include it, so `get_nav` and the score differ by 0.2%. Applying the same factor to opening and terminal means profit is multiplied by 0.998, not charged a cost.
- **Impact:** every score is silently rescaled; a NAV audit attributes the delta to environmental quality; the agent cannot see the number it will be scored on; the sign of profit never changes, so it does not model scarcity at all.
- **Fix:** give the adjustment its own signed bucket (or a named `npcCapacityCents` field) with an `ENVIRONMENTAL_QUALITY_PRODUCERS`-style registry entry in `src/farmbench/engine/scoring.ts`, apply it to terminal NAV only (or as a per-period cost), derive occupancy from uncapped per-owner bookings, and expose it through `src/farmbench/engine/state/nav.ts#navFor`.
- **Regression:** positive - with an arena, `get_nav` plus the published adjustment equals `scoreFarmRun(...).terminal.total`; negative - with no arena both are unchanged and `environmentalQuality` still equals `environmentalQualityBreakdown(...).totalCents`.

### NO-11 - `farmBookedUnits` mirror is lost, stale and can exceed capacity

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` increments `farmBookedUnits` only when the slot id already exists in the 7-day window, so a booking more than 7 days ahead is never mirrored; `src/farmbench/engine/competitor-arena.ts#elevatorSlots` only carries the prior value forward and never re-derives it from `state.scheduled`, so a consumed or cancelled delivery leaves its reservation counted until the day leaves the window; `withFarmSlotReservation` clamps to `capacityUnits` without subtracting `bookedUnits`, so `bookedUnits + farmBookedUnits` can exceed capacity (the invariant `assertCompetitors` checks each field separately). The web desk's "your share" can therefore be wrong in both directions.
- **Impact:** the published farm reservation is not a mirror of `state.scheduled` as its doc comment claims; capacity readouts disagree with the booking gate (NO-14).
- **Fix:** in `elevatorSlots`, recompute `farmBookedUnits` from `state.scheduled` deliveries for the slot day/year (the function would need the scheduled items or a callback), clamp to `max(0, capacity - npcBooked)`, and in `withFarmSlotReservation` clamp to `capacity - bookedUnits`.
- **Regression:** positive - book 100 bu for day 10, advance the window to day 10, and the slot shows 100; settle/cancel and it returns to 0; negative - an untouched slot stays at 0 and never exceeds `capacity - bookedUnits`.

### NO-12 - `CreateRunOptions.competitors` is declared but ignored

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/facade.ts` declares `competitors?: boolean` on `CreateRunOptions` (line 102, "Seed the NPC arena even when no non-default run label is supplied") but `createRun` gates arena creation only on `catalog.competitors !== undefined` (lines 197-205). No code reads `options.competitors`. Since `loadCatalogBundle` always loads `competitors.json`, every run gets the arena, the -20 bps NAV adjustment and the saturated elevator.
- **Impact:** callers cannot opt out despite the declared option; the arena's side effects are global and untoggleable.
- **Fix:** honour `options.competitors === false` in `src/farmbench/engine/facade.ts#createRun` (and thread the same flag to `src/farmbench/runner/dispatcher.ts#createSession`'s `StandardSystemOptions.competitors`), or remove the option and document the arena as unconditional.
- **Regression:** positive - `createRun({ competitors: false })` produces no `state.competitors` and `standardSystemNames` omits `competitors`; negative - `createRun({ competitors: true })` and the default still produce the same arena state hash.

### NO-13 - Slot `ownerId` attributes pooled bookings to one rotating owner

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` assigns `owner = ownerBookedUnits[index % ownerBookedUnits.length]` to each slot while `bookedUnits` is the pooled total. With four owners and seven slots, `npc-orchard` is the "owner" of slots 1 and 5, i.e. 10,000 pooled units attributed to a row that declares 1,000. The UI labels the column "Rotation holder" and says it is not the owner of every booked unit, but `SharedElevatorSlotState.ownerId` is documented as a "stable owner id for the booking".
- **Impact:** any consumer that trusts `ownerId` misattributes shared bookings; the orchard appears to hold five times its declared capacity.
- **Fix:** either publish a per-owner breakdown on the slot (`owners: {ownerId, bookedUnits}[]`) or remove `ownerId` from pooled slots in `competitor-arena.ts#elevatorSlots` and keep `competitorArenaSummary.bookedUnitsByOwner` as the owner authority; update `src/farmbench/engine/state/advanced-systems-state.ts#SharedElevatorSlotState`.
- **Regression:** positive - the sum of per-owner booked units equals the slot's pooled booked units; negative - no slot row claims an owner with zero declared units.

### NO-14 - Free-capacity readouts disagree with the booking gate

- **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (used by `get_elevator_matrix` via `receivingDestinationCapacities`) subtracts only `bookedDeliveryBu`, not `competitorQueueBuForDay`, while `schedule_delivery`/`scheduleHaulBooking` subtract both. `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` (the `get_elevator_slots` tool) reports `availableUnits = capacity - booked` and ignores `farmBookedUnits`, while `src/farmbench/engine/observe-views.ts` (`buildSalesObservationSlices`) subtracts it.
- **Impact:** an agent can be told a destination has room and then be refused, or see two different "available" numbers for the same day.
- **Fix:** make `remainingReceivingBu` accept and subtract the NPC queue (or reuse one shared `freeReceivingBu` helper used by both the matrix and the gate), and make `elevatorSlotReport` subtract `farmBookedUnits` like the observation slice.
- **Regression:** positive - `get_elevator_matrix.remainingCapacityBu` equals the gate's `capacityBu - booked - npcBooked`; negative - for an empty arena and no farm bookings both readouts equal the catalog band.

## Low

### NO-15 - `starting_parcel_ids` is validated but never consumed

- **Evidence class:** source-verified + committed-artifact.
- **Evidence:** `src/farmbench/catalog/schemas.ts#CompetitorDefinitionSchema` requires `starting_parcel_ids`, `src/farmbench/catalog/loader.ts#assertCompetitorReferences` resolves it, and nothing else reads it (grep of `src`). All four competitors claim the same `hill_quarter_160`.
- **Impact:** the catalog states a parcel claim the arena does not model; it can mislead about what the NPC owns.
- **Fix:** either consume it in `src/farmbench/engine/competitor-arena.ts#competitorState` (e.g. derive acres/opening from the parcel) or drop it from the schema and catalog rows.
- **Regression:** positive - changing the row's parcel id changes something observable (or is rejected); negative - all other competitor rows keep their hashes.

### NO-16 - Competitor tool domain is absent from the tool map; `get_competitors` can fall past the prompt slice

- **Evidence class:** source-verified.
- **Evidence:** `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tools.md` and `lat.md/tool-plumbing.md` contain no competitor-domain section, though `get_competitors`, `get_shared_market` and `get_elevator_slots` are registered (`domain: 'competitors'`). `src/farmbench/providers/prompt.ts#visibleToolNames` caps text-prompt names at 200 of roughly 500 registered tool-name literals and does not prioritize `get_competitors` (it is neither in `INFORMATION_DOMAIN_TOOL_NAMES` nor `EXPANSION_TOOL_NAMES`); native schemas remain complete. The exact rendered slice was not re-probed.
- **Impact:** the entity's status tool can be invisible to text-only providers, and the tool map omits the whole domain.
- **Fix:** add a `competitors` section to `lat.md/tool-catalog.md`, and add `get_competitors` (and `get_shared_market`) to the priority set in `src/farmbench/providers/prompt.ts#visibleToolNames` or document them as native-only.
- **Regression:** positive - a prompt built for the default run lists `get_competitors`; negative - the 200-name cap still holds and no unprioritized tool's presence changes another's ordering.

### NO-18 - `advanceCompetitorArenaState` advances one day regardless of elapsed days

- **Evidence class:** source-verified (+ committed test, not run).
- **Evidence:** the guard compares `completedClock` to `lastUpdate`; a single call applies exactly one return step and then stamps the completed clock. `tests/unit/engine/enh-competitor-arena-authority.test.ts` advances from opening to day 5 in one call and asserts `lastUpdateDay === 5`, i.e. the NAV moved one day while the timestamp jumped four. Normal phase ticking never skips, so this is latent.
- **Impact:** any caller that restores to a later clock or calls with a future clock gets a NAV path inconsistent with a day-by-day replay.
- **Fix:** loop day-by-day inside `advanceCompetitorArenaState` until the arena reaches `completedClock` (bounded by 365 * years), or reject a clock gap larger than one day.
- **Regression:** positive - advancing from day 1 to day 5 equals four successive one-day advances; negative - a same-clock call still returns the identical state and a normal next-day tick is unchanged.
