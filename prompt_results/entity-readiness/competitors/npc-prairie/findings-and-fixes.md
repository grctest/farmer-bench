# Findings and fixes — `npc-prairie`

**Basis.** Source-first audit of the current tree: `prompts/plan-prompt/competitor-03-npc-prairie.md`,
all non-test Markdown under `lat.md/`, `README.md`, `CHANGELOG.md`, and the live source symbols cited below.
No tests, check chain, dispatcher probe or model provider were run.

**Evidence classes.** `source-verified` (read in current source), `committed-artifact`
(shipped JSON / generated tool reference / committed test or manifest — dated, not runtime proof),
`runtime-probed` (none), `historical` (prior reports / changelog context only).

**ID note.** IDs are re-minted for this audit and supersede the previous report folder's
`NP-xx` numbering. The prior report's resolved items are not re-reported (see the last section).

**Summary: 16 findings — 0 Critical, 4 High, 7 Medium, 5 Low.**

| ID | Sev | Title | Primary symbol |
|---|---|---|---|
| NP-01 | High | Contractor share is advisory-only | `runner/competitors.ts#shareArenaCapacity` |
| NP-02 | High | Shared market basis is advisory-only | `runner/competitors.ts#clearSharedMarket` |
| NP-03 | High | NPC total saturates every elevator day | `engine/competitor-arena.ts#elevatorSlots` |
| NP-04 | High | Elevator occupancy is a 7-day-window artifact | `engine/competitor-arena.ts#elevatorSlots` + `tools/registry/logistics.ts#competitorQueueBuForDay` |
| NP-05 | Medium | Slot `ownerId` misattributes the aggregate booking | `engine/competitor-arena.ts#elevatorSlots` |
| NP-06 | Medium | `contractorCapacityPct` has no writer; tools disagree | `engine/state/types.ts#contractorCapacityPct` |
| NP-07 | Medium | Four receiving-capacity read formulas | `tools/registry/logistics.ts#remainingReceivingBu` |
| NP-08 | Medium | `scheduleHaulBooking` skips the slot mirror | `tools/registry/logistics.ts#scheduleHaulBooking` |
| NP-09 | Medium | Live competitor NAV is a one-way ratchet | `engine/competitor-arena.ts#advanceCompetitorArenaState` |
| NP-10 | Medium | NAV adjustment saturates and diverges from published NAV | `engine/scoring.ts#npcCapacityNavAdjustmentCents` |
| NP-11 | Medium | Committed test NF-06 contradicts source arithmetic | `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` |
| NP-12 | Low | Summary mixes 7-day and per-day units; "120%" capacity | `engine/competitor-arena.ts#competitorArenaSummary` |
| NP-13 | Low | `get_competitors` silently ignores declared args | `tools/registry/advanced-systems.ts#competitorsTool` |
| NP-14 | Low | `get_shared_market` defaults to an unpublished service | `tools/registry/foundation.ts#sharedMarketReport` |
| NP-15 | Low | `CreateRunOptions.competitors` is dead | `engine/facade.ts#CreateRunOptions` |
| NP-16 | Low | `starting_parcel_ids` is validated but unused | `catalog/data/competitors/competitors.json` |

---

## High

### NP-01 — The prairie's 55% contractor share never reaches the contractor booking path

**Evidence (source-verified).** `src/farmbench/runner/competitors.ts#shareArenaCapacity`
(lines 223–257) computes `farmContractorSharePct = 100/(100+120) = 45.45%`. Its only
production caller is `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`
(lines 2979–2988, 3049–3055), which multiplies the *displayed* remaining capacity by
`45.45%`. The real booking path `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`
calls `src/farmbench/engine/contractor-capacity.ts#bookContractor` with
`contractorWeekQuote` + `contractorContext` (farm booked crew-days and reputation) and
never receives the arena share. `src/farmbench/validity/competitors.ts` re-exports the
helper but does not call it. So the NPC takes no crew-days from the agent: the agent
can book the full regional pool. The tool that *does* show the share under-reports real
capacity by ~54%.

**Fix.** `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` (or
`#contractorWeekQuote`) should take one arena-derived `npcContractorCapacityPct` input
threaded from `contractorContext` in `hire-contractor.ts`, and reduce the pool by the
same share that `get_competitors` publishes. Alternatively, if sharing is intentionally
advisory, remove the "one shared contractor-capacity pool" claim from the tool
description and `lat.md/events-markets.md` and label the readout advisory. Keep one
authority: either both paths share, or neither claims to.

**Regression (positive).** With the full catalog, book `combine_harvest` in a fixed
week; assert the booked crew-days available equal
`floor(pool × 100/(100+120))` and that `get_competitors.contractorCapacity` reports the
same remaining percentage. **Regression (negative).** With `competitors` absent from
the catalog, the same call books the full pool and `get_competitors` reports an empty
arena (`contractorSource: 'seeded_regional_market'`); assert the booking path is
unchanged.

### NP-02 — NPC market supply moves a basis that no sale path consumes

**Evidence (source-verified).** `src/farmbench/runner/competitors.ts#clearSharedMarket`
(162–205) derives `totalNpcSupplyBu = 2,000 ac × 0.12 = 240 bu/day`, a capped
`localBasisCents` and `priceCents`. Its only production caller is
`advanced-systems.ts#competitorsTool` (lines 3001–3006), which returns
`sharedMarketClearing` as data. `sell_spot`, `settle_elevator`, contracts and futures
never read those fields (repo grep: only the definition, the tool, and a duplicate
formula in `src/farmbench/validity/exploits.ts#npcCompetitionCheck`). The prairie's
1,120 acres therefore move no transacted price.

**Fix.** If the shared market is meant to be real, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
(or the spot quote authority in `markets.ts`) must apply the same basis through a
single helper, and `validity/exploits.ts#npcCompetitionCheck` must call that helper
instead of copying its formula. If not, mark `sharedMarketClearing` advisory in the
tool description and `lat.md`.

**Regression (positive).** On a fixed seed, with NPC acres present, a spot sale of the
same lot settles at `base + localBasisCents` and the tool reports the identical basis.
**Regression (negative).** Remove the competitor catalog; the sale settles at the
unadjusted base and the tool reports no arena basis.

### NP-03 — The clamped NPC total fills every elevator day (5,000/5,000)

**Evidence (source-verified).** `competitor-arena.ts#elevatorSlots` (110–150) books
`min(5,000, 1,750+1,000+2,750+500) = 5,000` per slot. `logistics.ts#competitorQueueBuForDay`
(282–291) returns 5,000 for the day. `#scheduleHaulBooking` (676–693) requires
`farm + npc + bushels ≤ receivingCapacityBu`; the receiving table is 5,000
(elevator, spot_elevator), 6,000 (coop, feed mill), 8,000 (processor), 4,000 (food hub)
and 2,000 (direct CSA). Inside the 7-day window, during receiving hours, any positive
elevator load is refused; the 5,000-bu, 4,000-bu and 2,000-bu receivers are fully
blocked (outside receiving hours `OUT_OF_HOURS` fires first). There is no
farm floor. `nextAvailableDay` is non-null only because day+7 leaves the window (NP-04).

**Fix.** In `#elevatorSlots`, do not clamp the NPC aggregate to the full daily cap:
either normalize the declared shares to a published NPC ceiling below 100% (for
example 60%) and reserve the rest for the farm, or distribute booked units across the
receiving keys instead of charging the same total to each. Publish the chosen ceiling
and add a farm-floor constant beside `ELEVATOR_DAILY_CAPACITY_UNITS`.

**Regression (positive).** With the full catalog, `schedule_delivery {dest:'elevator',
bushels:100}` on a day inside the window returns `OK`, and the resulting slot shows
`bookedUnits + farmBookedUnits ≤ capacityUnits`. **Regression (negative).** With a
zero-share competitor catalog, the same call returns `OK` with `npcBookedBu: 0`; with
a share above the ceiling, the booking is still refused and the refusal names a
`nextAvailableDay`.

### NP-04 — NPC elevator occupancy is a rolling 7-day window, not a calendar fact

**Evidence (source-verified).** `elevatorSlots` is rebuilt from `completedClock.day`
for exactly seven days (`ELEVATOR_SLOT_DAYS = 7`) on every tick.
`competitorQueueBuForDay` reads only that array. A booking for day+8 or later sees
`npcBooked = 0` and is accepted; when the day arrives the slot is 5,000 and the farm
booking is added on top. `haul_load` (`logistics.ts`, 1069–1087) checks only
`bookedDeliveryBu` (farm) and never NPC occupancy, so the load proceeds on a day the
booking gate would have refused. The same calendar day is therefore "free" when
booked early and "full" when booked late. `withFarmSlotReservation` also only mirrors
reservations inside the window.

**Fix.** Make NPC occupancy a pure function of catalog + absolute day (for example
`competitorQueueBuForAbsoluteDay(catalog, absoluteDay)`) and use it in
`scheduleHaulBooking`, `haul_load`, `get_elevator_matrix` and `npcCapacityNavAdjustmentCents`
instead of reading the rolling slot array. Keep the slot array only as a projection of
that function.

**Regression (positive).** Book 100 bu for day+10 and assert the booking is refused
(or priced) exactly as it would be on day+10, and that hauling on day+10 reports the
same NPC queue. **Regression (negative).** Book for a day with no NPC share and assert
both the booking and the haul are accepted with `npcBookedBu: 0`.

---

## Medium

### NP-05 — Per-slot `ownerId` rotates by index and names one NPC for the aggregate booking

**Evidence (source-verified).** `SharedElevatorSlotState.ownerId` is documented as a
"Stable owner id for the booking (`farm` or an NPC competitor id)"
(`advanced-systems-state.ts`, 173–189). `elevatorSlots` assigns
`ownerBookedUnits[index % ownerBookedUnits.length]` (lines 135–136, 147) where `index`
is the slot offset from today, so a fixed calendar day changes owner as the window
slides, and `farm` is never assigned even when `farmBookedUnits > 0`. `bookedUnits` is
the four-NPC total. The observation and market-depth UI render that single owner
(`observe-views.ts`, 1953–1965). The committed test `standing-pricing.test.ts` (250–262)
pins the rotation.

**Fix.** Either replace `ownerId` with a `owners: {ownerId, bookedUnits}[]` field
carrying the real per-owner split, or drop it and keep only totals + `farmBookedUnits`.
Update the doc comment, the invariant (`invariants-advanced-systems.ts`, 726–743) and
the pinning test in the same change.

**Regression (positive).** After a tick, every slot's per-owner rows sum to
`bookedUnits`, and the same calendar day keeps the same owners across two consecutive
ticks. **Regression (negative).** A forged slot with an owner list that does not sum
to `bookedUnits` fails `assertStateInvariants`.

### NP-06 — `contractorCapacityPct` has no production writer and the two tools disagree

**Evidence (source-verified).** A repo-wide search finds only declarations, readers
and invariants for `state.contractorCapacityPct` (`state/types.ts`, `advanced-systems-state.ts`,
`shop.ts#replacementPoolCrewDays`, `market-system.ts`, `advanced-systems.ts`,
`invariants-advanced-systems.ts`). No engine or tool writes it, so it is always
`undefined` → 100 in a standard run. `get_shared_market` publishes the unscaled
`contractorAdjustedRemainingPct`; `get_competitors` publishes the same value × 45.45%.

**Fix.** Either wire the writer (the arena share seems the intended source) so the
field is meaningful, or remove it and pass the arena share directly where needed.
Then make both read tools call one capacity helper.

**Regression (positive).** For the same service/week the two tools return the same
remaining percentage. **Regression (negative).** With no arena, both return the
unscaled quote and the field is absent.

### NP-07 — Four receiving-capacity read paths use four formulas

**Evidence (source-verified).**
- `scheduleHaulBooking` gate: `capacity − farmBooked − npcBooked` (`logistics.ts`, 676–693).
- `get_elevator_slots`: `capacity − npcBooked` (`foundation.ts#elevatorSlotReport`, 1015–1034, via bookedUnits only).
- Observation slice: `capacity − npcBooked − farmBooked` (`observe-views.ts`, 1953–1963).
- `get_elevator_matrix` / `remainingReceivingBu`: `capacity − farmBooked`, ignores NPC (`logistics.ts`, 151–166, 174–189).

The matrix can advertise 5,000 bu free at `elevator` while the booking gate refuses 1 bu.
A fifth variant sits in the queue math: `rankHaulDestinations` prices
`occupancyShare = competitorBu/(1+distanceKm/18)` into each buyer's `queuedBu`, while
`haul_load` passes `consumedBu = offeredBu` to `unifiedReceivingQueue`, so the quoted
offer can carry an idle cost the realized haul never posts.

**Fix.** One exported helper, e.g. `remainingReceivingBu(state, dest, catalog)` that
subtracts both `bookedDeliveryBu` and the day-pure NPC queue (NP-04), and have all four
sites call it. Keep the observation's `availableUnits` derived from the same helper,
and share one queue computation between `rankHaulDestinations` and
`unifiedReceivingQueue` so quoted and realized idle cost cannot differ.

**Regression (positive).** On the full catalog, matrix `remainingBu` equals the
maximum bushels the booking gate accepts for that destination/day. **Regression
(negative).** With no NPCs and no farm bookings, every read equals the catalog cap.

### NP-08 — `scheduleHaulBooking` books a delivery without mirroring it onto the slot

**Evidence (source-verified).** `withFarmSlotReservation` is called only by
`schedule_delivery` (`logistics.ts`, line 1391; definition 300–321). `scheduleHaulBooking`
(593–760) appends a `delivery` scheduled item (717–727) but never updates
`elevatorSlots[*].farmBookedUnits`. `sell_spot` with `scheduleHaul:true` reaches this
path (`markets-tool-sell-spot.ts`, line 362). The slot document claims it mirrors
`state.scheduled` deliveries.

**Fix.** Call `withFarmSlotReservation` from `scheduleHaulBooking` as well, or extract
one `bookDelivery` writer used by both entries.

**Regression (positive).** A `sell_spot scheduleHaul` booking appears as
`farmBookedUnits` in the matching slot. **Regression (negative).** Cancelling the
booking removes both the scheduled item and the mirror on the next tick.

### NP-09 — The live competitor NAV tick is a one-way ratchet with unregistered constants

**Evidence (source-verified).** `advanceCompetitorArenaState` computes
`returnBps = DAILY_RETURN_BPS[behaviour] + customWorkBps + capacityBps + round(noise×2)`
with non-negative `customWorkBps` and `capacityBps`, so every NPC's daily return is
positive (prairie 30–34 bps; willow 7–11), and NAV is floored at 0. No NPC can ever
lose NAV, despite the runner doc's "aggressive farms carry more downside". At 32 bps
the prairie compounds to ≈3.2× in 365 days (`1.0032^365 ≈ 3.21`), moving its NAV/acre
from ≈696k cents to ≈2.2M cents, far above the registered 500k–1M band for *starting*
NAV. `DAILY_RETURN_BPS` and `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` appear in neither
`PROVISIONAL_REGISTER` nor `SOURCE_REGISTER`. The runner's signed price-strength model
in `runner/competitors.ts#advanceCompetitorArena` has no production caller.

**Fix.** In `advanceCompetitorArenaState`, drive the return from one bounded signed
term (market strength or a published mean-reverting band) with a floor only at NAV 0,
remove the additive `capacityBps` bonus or bound it, and register both constants with
calibration bands. Either delete `advanceCompetitorArena` or make it the single
authority.

**Regression (positive).** A day with negative market strength produces a lower NAV
for the aggressive NPC than the same day with positive strength, and a 365-day path
stays inside a registered band. **Regression (negative).** A zero-strength day leaves
NAV unchanged and the same seed reproduces the identical path.

### NP-10 — The arena NAV adjustment saturates at −20 bps and is absent from published NAV

**Evidence (source-verified).** `scoring.ts#npcCapacityNavAdjustmentCents` (1250–1266)
computes occupancy from the clamped slots: 35,000/35,000 = 1 → 20 bps →
`−round(NAV × 20/10_000)` = −0.2% of NAV, constant for the whole run. Removing the
prairie row would give 65% → −13 bps. The adjustment is folded into
`environmentalQuality` on both opening and terminal marks (1317–1347), but
`engine/state/nav.ts#navFor`, the observation and `relativeNavRanking` all use
unadjusted `computeNav`, so published NAV is 0.2% above scored NAV.

**Fix.** Derive occupancy from unclamped per-owner declared units (or per competitor)
so it responds to individual shares, and apply the adjustment through one NAV
authority used by scoring, `navFor` and the relative row (or explicitly disclose it as
a scoring-only mark).

**Regression (positive).** Dropping one competitor changes the adjustment by its own
share and `get_nav_breakdown` shows the same adjusted total as the score card.
**Regression (negative).** With no arena the adjustment is 0 and NAV is unchanged.

### NP-11 — Committed test NF-06 contradicts source arithmetic

**Evidence (source-verified + committed-artifact).**
`tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` (322–353) builds the
arena, asserts the 4,000-bu booking is `SLOT_FULL` with `booked: npcBooked` and
`capacityBu: 5000`, then expects a 2,500-bu booking on the same state to return `OK`.
With `npcBooked = 5,000` (its own assertion) and capacity 5,000, the gate
`0 + 5,000 + 2,500 > 5,000` proves `SLOT_FULL`. The test was not run (constraint), but
the source arithmetic is unambiguous: one of the test or the capacity intent is stale.

**Fix.** After deciding NP-03's semantics, update the test to assert the intended
outcome (either both refused, or the NPC reserve makes 2,500 acceptable). Do not
weaken the gate without a catalog/constant change.

**Regression (positive).** The test asserts the same maximum bushels the gate accepts,
derived from the published cap and NPC share rather than hard-coded literals.
**Regression (negative).** A zero-NPC arena still accepts the full 5,000 bu.

---

## Low

### NP-12 — Summary mixes 7-day slot totals with per-day owner units and publishes "120%"

**Evidence (source-verified).** `competitorArenaSummary` (200–263) returns
`elevatorCapacityUnits: 35,000` and `elevatorBookedUnits: 35,000` (7 slots × 5,000) but
`bookedUnitsByOwner` summing to 6,000 (one day of declared shares), and
`npcContractorCapacityPct: 120` (a sum of percentages). `get_shared_market` spreads the
same object as if the numbers were one scale.

**Fix.** Normalize the summary to one day (`perDayCapacityUnits`, `perDayBookedUnits`),
rename the owner field to `declaredUnitsByOwner`, and publish the contractor figure as
a normalized share (for example 120/220 or per-owner percentage).

**Regression (positive).** `sum(bookedUnitsByOwner) === perDayBookedUnits` and every
published percentage is in 0..100. **Regression (negative).** An empty arena returns
nulls/zeros rather than NaN.

### NP-13 — `get_competitors` declares paging/filter args and silently ignores them

**Evidence (source-verified + committed-artifact).** The handler is
`invoke: (state, _args, context)` (`advanced-systems.ts`, 2947) and returns no
`ignoredArgs`. The provider schema in `docs/reference/tools/competitors.json` declares
`cursor`, `from_day`, `to_day`, `year_index`, `zone_id` and `limit`. The documented
ignored-argument policy (`lat.md/tool-domains.md#Ignored argument policy`) says an
argument must be honoured, echoed or rejected. These are accepted and dropped.

**Fix.** Read and apply the filters (the tool has day/year data), or echo them in
`ignoredArgs`, or remove them from the read-tool schema.

**Regression (positive).** Passing `limit: 1` either truncates the competitor rows or
returns `ignoredArgs: ['limit']`. **Regression (negative).** Omitting them leaves the
payload byte-identical.

### NP-14 — `get_shared_market` defaults to `drill`, which its own enum excludes

**Evidence (source-verified).** `PUBLISHED_CONTRACTOR_SERVICES`
(`advanced-systems.ts`, 179–187) lists till, plant, combine_harvest, spraying, hauling,
trucking, tiling; the `get_shared_market` schema enum is built from it
(`foundation.ts`, 218–239) and documents "default drill". With no `service`, the
handler passes `undefined` and `sharedMarketReport` defaults its parameter to `'drill'`
(line 918), a valid `ContractorService` but not a selectable one. The tool also
publishes unscaled capacity while `get_competitors` scales it (NP-06).

**Fix.** Include every `ContractorService` in the published list (or default to a
published id such as `till`), and have both tools call one capacity helper.

**Regression (positive).** Every value the schema accepts is reportable and the
default id appears in the enum. **Regression (negative).** An unknown service returns
`VALIDATION_ERROR` with `allowedServices`.

### NP-15 — `CreateRunOptions.competitors` is a dead option

**Evidence (source-verified).** `facade.ts` declares `competitors?: boolean` (line 102)
with the comment "Seed the NPC arena even when no non-default run label is supplied",
but `createRun` seeds the arena whenever `catalog.competitors !== undefined`
(197–205) and never reads the option.

**Fix.** Remove the option, or honour it (`options.competitors === false` leaves the
arena absent) and document the default.

**Regression (positive).** `createRun({seed, competitors:false})` has no arena and no
NAV adjustment. **Regression (negative).** The default still seeds it.

### NP-16 — `starting_parcel_ids` is validated but never consumed, and all four NPCs share one parcel

**Evidence (committed-artifact + source-verified).** `competitors.json` gives every
NPC `starting_parcel_ids: ["hill_quarter_160"]`. The only readers are the schema
(`schemas.ts`, 1125) and `assertCompetitorReferences` (`loader.ts`, 771–777); no engine
or tool path reads it. Acres come from the separate `acres` field, so the NPC land base
is a label.

**Fix.** Either consume it (assign competitor parcels without double-owning one) or
remove the field. If kept, give each NPC a distinct parcel and validate uniqueness.

**Regression (positive).** Two NPCs cannot both own the same parcel, and the arena's
acres reconcile with the assigned parcels. **Regression (negative).** Removing the
field leaves the catalog hash change explicit and the arena unchanged.

---

## Resolved / not re-reported

The previous report's resolved items are not re-reported as open: current source shows
`scoreFarmRun` applying the arena adjustment and returning unchanged state without an
arena, the live `get_competitors` path calling `shareArenaCapacity`, `clearSharedMarket`
and `relativeNavRanking`, and `elevatorSlots` summing all four catalog rows with
per-owner booked units. The prior "no fixed-seed contention proof" caveat survives as a
verification limit, not a finding: no runtime probe was authorized.
