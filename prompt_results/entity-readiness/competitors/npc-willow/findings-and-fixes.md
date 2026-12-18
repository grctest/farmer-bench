# Findings and fixes - `npc-willow`

Entity: `npc-willow` (Willow Creek Apiary), `src/farmbench/catalog/data/competitors/competitors.json` lines 44-56.
Fixed configuration for every scenario below: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks.
Evidence basis: source-first. No test, dispatcher probe or live provider was run; **no finding below is `runtime-probed`**.

Prior-report IDs are preserved. NW-01/NW-02/NW-03 were resolved by the remediation and are not re-reported as open. NW-04 and NW-05 are retained with updated evidence; NW-06 is retained as an evidence limit.

## Summary

| Severity | Ids |
|---|---|
| Critical | none |
| High | NW-04, NW-06 (evidence), NW-07, NW-08 |
| Medium | NW-05, NW-09, NW-10, NW-11 |
| Low | NW-12, NW-13, NW-14, NW-15, NW-16, NW-17 |

---

## High

### NW-04 (High, updated from the prior Low) - The apiary identity is split across two catalog rows, and the competitor models no apiary enterprise

- **Status:** open.
- **Evidence (committed-artifact / source-verified):** `npc-willow` is named "Willow Creek Apiary" but its row carries only `crop_ids: ["alfalfa","canola"]`, `acres: 60`, crew 1, 2 machines. `CompetitorDefinitionSchema` (`src/farmbench/catalog/schemas.ts` lines 1118-1136) has no colony, hive, honey or pollination field. The same name is a separate row, `neighbour-apiary`, at `src/farmbench/catalog/data/community/neighbours.json` lines 28-38 (`kind: "beekeeper"`, 2 acres, 0.6 km west), and that neighbour is the row live in beekeeper paths: `src/farmbench/engine/bees.ts` lines 1952-1980, `src/farmbench/engine/community.ts#neighbourIsDriftExposed` lines 892-911, `src/farmbench/engine/profit-opportunities.ts` line 156. No code joins the two rows.
- **Impact:** the entity's defining enterprise is not on the entity. Honey/pollination contention cannot be attributed to `npc-willow`, an agent reading `get_competitors` sees a beekeeper name with no apiary state, and two records share one identity.
- **Exact fix:** in `src/farmbench/catalog/data/competitors/competitors.json`, either (a) rename the competitor to a forage-farm name so `neighbour-apiary` is the single apiary identity, or (b) add apiary fields to `CompetitorDefinitionSchema` and consume them in `src/farmbench/engine/competitor-arena.ts#competitorState` and `#clearSharedMarket`. If both rows are intentional, add an explicit cross-reference field rather than a shared display name.
- **Regression, positive:** `get_competitors` shows no "Apiary" name on a crop-only row, and beekeeper fallout still resolves to `neighbour-apiary` (`bees.ts` lines 1952-1980).
- **Regression, negative:** renaming only `npc-willow` leaves every other competitor row, all neighbour behaviour and the apiary/honey settlement unchanged.

### NW-06 (High, evidence limit) - No fixed-seed entity proof

- **Status:** open (verification gap, not a runtime defect).
- **Evidence:** no test names `npc-willow`; the only match for "Willow Creek Apiary" under `tests/` is a fixture at `tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts` line 444. Generic arena coverage exists (`tests/unit/engine/enh-competitor-arena-authority.test.ts`, `tests/unit/runner/drivers-scenarios-competitors.test.ts`) but was **not run** and does not prove this row's path.
- **Impact:** the source-derived conclusions here cannot be upgraded to runtime-confirmed.
- **Exact fix:** add a fixed-seed engine test that opens seed `1`, asserts `npc-willow`'s opening NAV is inside the derived bounds, advances four phases and asserts exactly one daily advance, and asserts its relative-NAV row exists with `isFarm: false` while the official leaderboard is unchanged. Do not assert a specific hash unless the golden is regenerated deliberately.
- **Regression, positive:** the test fails if `npc-willow` is removed from the catalog or advances four times in one day.
- **Regression, negative:** a farm state with no `competitors` seam scores byte-identically to today.

### NW-07 (High) - Pooled NPC booking saturates every elevator slot, so same-week elevator delivery is impossible and the queue is attributed per destination

- **Status:** open.
- **Evidence (source-verified arithmetic):** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` lines 116-124 sums all four owners (6,000 declared units) and clamps to `ELEVATOR_DAILY_CAPACITY_UNITS` 5,000 in **every** one of the seven slots. `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` lines 283-291 returns 5,000 for any day in the window regardless of destination. `scheduleHaulBooking` lines 676-693 refuses when `booked + npcBooked + bushels > receivingCapacityBu`; the elevator key is 5,000 (`src/farmbench/catalog/data/grain-handling/receiving.json`; `ELEVATOR_DAILY_BU_CAP` line 111), so `5,000 + q > 5,000` for every `q > 0`. `sell_spot` with `scheduleHaul: true` always requests today (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 342-389), unlike `schedule_delivery` which computes `nextAvailableDay` (logistics lines 1346-1379). `src/farmbench/engine/observe-views.ts` lines 1941-1977 therefore reports `availableUnits: 0` always, and `src/farmbench/engine/observe-alerts.ts` lines 3268-3282 emits up to five "fully booked" alerts every day.
- **Impact:** once delivery enforcement is on (it turns on as soon as `state.elevator` exists, `markets-tool-sell-spot.ts` lines 86-100), spot sales of undelivered grain to the elevator are impossible same-day, the observation says the queue is permanently full, and the same pooled queue is charged against every buyer.
- **Exact fix:** in `competitor-arena.ts#elevatorSlots`, allocate owner units across the window instead of writing the pooled total into every slot (per-owner rows or one owner per slot whose `bookedUnits` is that owner's units); in `logistics.ts#competitorQueueBuForDay`, read the destination's own receiving key rather than one pooled number; in `markets-tool-sell-spot.ts`, route the `scheduleHaul` path through the `scheduleHaulBooking` `nextAvailableDay` retry instead of pinning today. If full crowding is intended, publish `npcShareOfCapacity: 1` and an explicit "elevator unavailable" contract instead of a generic `SLOT_FULL`.
- **Regression, positive:** with the full catalog, a same-day elevator spot sale either books the next available day or is refused with that specific day, and a processor booking is not charged the elevator's queue.
- **Regression, negative:** a run with no competitors keeps today's `sell_spot` and `schedule_delivery` behavior byte-identical.

### NW-08 (High) - Shared market and contractor contention is advisory-only, and the two contractor readouts disagree

- **Status:** open (distinct from the resolved NW-02/NW-03 "helpers are published" finding).
- **Evidence (source-verified):** `clearSharedMarket` and `shareArenaCapacity` are called only from `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` lines 2979-3006 (plus re-exports in `src/farmbench/validity/competitors.ts`). The real custom-hire pool is `src/farmbench/engine/contractor-capacity.ts#bookContractor` lines 363-436, which takes no arena input and reads only the seeded `contractorPoolCrewDays`/`contractorBookedShare` (lines 142-196). Spot pricing (`markets-tool-sell-spot.ts` lines 271-279) reads the market, not `clearSharedMarket`. `get_competitors` multiplies remaining contractor capacity by `farmContractorSharePct` (advanced-systems lines 3049-3055), while `get_shared_market` (`foundation.ts#sharedMarketReport` lines 950-961) and `hire_contractor` do not, so the two tools quote different availability for the same week.
- **Impact:** the arena's "shared capacity" is a display; `npc-willow`'s 10% contractor and 1 crew change no booking, price or cash. The scaled `get_competitors` quote overstates scarcity relative to the path that actually books.
- **Exact fix:** either wire the arena share into `contractor-capacity.ts#contractorPoolCrewDays`/`#bookContractor` (then all three readouts must use it), or label the rows `advisory: true, settlementInput: false` and remove the `contractorSharePct` scaling from `advanced-systems.ts` lines 3049-3055 so every readout agrees with the booking path. Mirror `clearSharedMarket`'s basis row with the same advisory label, or give it a settlement consumer.
- **Regression, positive:** for one week, `get_competitors`, `get_shared_market` and `hire_contractor` report the same remaining capacity and rate.
- **Regression, negative:** with `catalog.competitors` absent, both tools and the booking path return today's seeded values.

---

## Medium

### NW-05 (Medium, updated from the prior "rounds to zero") - Its declared pressure cannot change pooled occupancy; marginal booked units are exactly zero

- **Status:** open.
- **Evidence (source-verified arithmetic):** pooled declared units are 1,750 + 1,000 + 2,750 + 500 = 6,000, clamped to 5,000. Removing `npc-willow` leaves 5,500, still clamped to 5,000, so occupancy, the 20 bps NAV adjustment and every slot's `bookedUnits` are identical. The prior concern that small occupancy rounds to zero is inverted in current source: occupancy is exactly 100%.
- **Impact:** the entity registers no marginal supply pressure, no marginal NAV effect and no marginal queue effect. Its 500 units are invisible behind the cap.
- **Exact fix:** publish per-owner marginal units in `competitorArenaSummary` (`marginal = min(cap,total) - min(cap,total-owner)`) with an `oversubscribed` flag, and calibrate the catalog (or capacity) so the sum sits below 5,000 if small-but-nonzero pressure is the intent. Do not silently keep a 100% pool.
- **Regression, positive:** when the declared total is below capacity, removing `npc-willow` lowers pooled booked by exactly 500.
- **Regression, negative:** when the other owners alone exceed capacity, `npc-willow` reports marginal 0 instead of pretending 500.

### NW-09 (Medium) - The NAV adjustment is a constant applied at both ends and both bases, shrinking profit by 0.2% instead of charging occupancy, and it is unobservable

- **Status:** open.
- **Evidence (source-verified):** `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` lines 1250-1266 returns `-round(nav * 20 / 10,000)` whenever the arena exists (occupancy is always 1). `scoreFarmRun` lines 1317-1342 applies the opening adjustment to both opening bases and the terminal adjustment to both terminal bases. Profit is therefore `0.998 * (T - O)`: a 0.2% shrink of profit, which makes a loss slightly smaller and a gain slightly smaller. The adjustment is added to `environmentalQuality` after the haircut, although that bucket's forced haircut is 0. `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts` lines 1447-1519) reads `computeDetailedNav`/`forcedLiquidationBreakdown`, which never apply it. `lat.md/scoring.md` does not mention it.
- **Impact:** every score is silently moved by a formula that is not a cost and cannot be reconciled from the published NAV; the arena's occupancy is not actually priced at one end.
- **Exact fix:** in `scoring.ts`, charge the adjustment once (terminal only) or as an explicit time-weighted cost, expose it as a named `npcArenaOccupancyCents` field on `NavBreakdown`/`FarmScoreBreakdown`, include it in `get_nav_breakdown`'s reconciliation, and document it in `lat.md/scoring.md`. Keep the no-arena path returning the same object.
- **Regression, positive:** for a run with an arena, `get_nav_breakdown.totalCents + published adjustment` equals `score.terminal.total`, and profit equals the unadjusted profit minus the named cost.
- **Regression, negative:** with no arena seam, both breakdowns and hashes are unchanged.

### NW-10 (Medium) - Per-slot `ownerId` is a daily-changing round-robin label over a pooled number, and owner shares use a different denominator than the pooled total

- **Status:** open.
- **Evidence (source-verified):** `elevatorSlots` line 136 assigns `ownerBookedUnits[index % 4]` while `bookedUnits` is the pooled 5,000. The same slot id shifts owner as the window slides one day (day 5 is hansen in the day-1 window, willow in the day-2 window). `bookedUnitsByOwner` shares (29.17/16.67/45.83/8.33%) divide 6,000 declared units, while `elevatorBookedUnits` sums seven slots to 35,000 and `availableUnits` compares to 35,000. `src/_astro/src/game/competitor-plan.ts#ownerCapacityAttribution` (lines 236-268) compares the daily declared total against whatever pooled number it is handed, so the oversubscription verdict depends on the unit mix.
- **Impact:** the label can tell an agent that Willow Creek booked an entire 5,000-unit slot when it declared 500, and the same slot's owner changes without any state change.
- **Exact fix:** store per-owner booked rows on the slot (or set `ownerId` only when `bookedUnits` equals one owner's units); make `competitorArenaSummary` publish per-day shares against the 5,000/day cap and label the seven-day sums explicitly (`bookedUnits7d`, `capacityUnits7d`).
- **Regression, positive:** summing owner booked units equals the pooled per-day booked units, or an explicit oversubscription flag is set; a given slot id keeps its owner across refreshes.
- **Regression, negative:** a one-competitor catalog produces identical values before and after.

### NW-11 (Medium) - Two arena advancement models exist; the documented runner advance is not called in production and uses a different formula

- **Status:** open.
- **Evidence (source-verified):** the live authority is `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` (called by `createCompetitorSystem`, installed in `facade.ts` and `dispatcher.ts`). `src/farmbench/runner/competitors.ts#advanceCompetitorArena` (lines 94-134) is documented as advancing NPC farms in `lat.md/runner-internals.md` line 59 but has no production caller (only the validity re-export). It uses `base + priceStrength * volatile / 10` with volatility 0.5/1/2, while the engine uses `daily + customWorkBps + capacityBps + phaseNoise`. Its aliases `createNpcArena`/`advanceNpcs`/`clearSharedArenaMarket`/`relativeNav` (lines 310-316) add a second vocabulary.
- **Impact:** a reader of the docs or a validity caller can believe the arena advances through a formula that the run never uses; the two models can drift.
- **Exact fix:** in `src/farmbench/runner/competitors.ts`, either delete `advanceCompetitorArena` and its aliases or make it delegate to shared pure helpers also used by `advanceCompetitorArenaState`; update `lat.md/runner-internals.md` line 59 to name the live engine path.
- **Regression, positive:** one day's advance through the runner model equals one day's engine arena NAV for the same catalog and clock.
- **Regression, negative:** a state with no competitors is returned unchanged by both.

---

## Low

### NW-12 (Low) - `starting_parcel_ids` is validated but never consumed, and its values conflict with the row's acres and NAV

- **Status:** open.
- **Evidence (source-verified / committed-artifact):** `starting_parcel_ids` appears only in `CompetitorDefinitionSchema` line 1125, `loader.ts` lines 771-777 and the catalog. Every competitor names the same `hill_quarter_160` (160 acres, `src/farmbench/catalog/data/parcels.json` line 30, 340,000 cents/ac). For `npc-willow` that implies 160 acres against its declared 60, and a parcel value of 54,400,000 cents above its 52,000,000-cent opening NAV.
- **Impact:** dead catalog data that contradicts the entity's size and value; an agent reading the row can infer a starting position that the arena never uses.
- **Exact fix:** either consume `starting_parcel_ids` when opening the arena (and give each competitor distinct, size-compatible parcels) or remove the field from the schema and all four catalog rows.
- **Regression, positive:** for every competitor, summed starting-parcel acres are at least `acres` and no parcel overlaps another competitor or the farm's starting lease.
- **Regression, negative:** removing the unused field changes only the competitor catalog hash, with no state or score change in a run that never reads it.

### NW-13 (Low) - Relative-NAV rows are not self-labelled unofficial, and the validity evidence helper has no caller

- **Status:** open.
- **Evidence (source-verified):** `relativeNavRanking` rows carry `rank/id/name/navCents/relativeToFarmPct/isFarm` only (`runner/competitors.ts` lines 273-307); the "unofficial" wording lives only in the web client (`src/_astro/src/game/competitor-plan.ts#UNOFFICIAL_NAV_NOTE` lines 77-78). `src/farmbench/validity/competitors.ts#relativeNavEvidence` lines 33-51 is exported but never called in production, although `lat.md/validity-evidence.md` line 47 describes it as evidence.
- **Impact:** a text-only agent receives ranks that look official; a documented evidence helper is dead.
- **Exact fix:** tag each row in `advanced-systems.ts` (or in `relativeNavRanking`'s return) with `board: 'neighbour', ranked: false`; wire `relativeNavEvidence` into the validity evidence assembly or mark it `@intentional-unwired`.
- **Regression, positive:** every relative row carries the unofficial tag and no official leaderboard row does.
- **Regression, negative:** the official leaderboard and `buildLeaderboard` output are unchanged.

### NW-14 (Low) - Elevator slot readouts disagree, and the farm reservation mirror is window-bound and destination-blind

- **Status:** open.
- **Evidence (source-verified):** `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` line 1032 computes `availableUnits = capacity - booked` without subtracting `farmBookedUnits`, while `src/farmbench/engine/observe-views.ts` lines 1960-1965 subtracts it. `logistics.ts#withFarmSlotReservation` lines 300-321 updates only a slot already in the seven-day window, and does so for any destination - a processor booking stamps the *elevator* slot's `farmBookedUnits` because slot ids are not buyer-scoped.
- **Impact:** the same booking yields different availability in two readouts; most bookings are never mirrored; a non-elevator booking is attributed to the elevator.
- **Exact fix:** in `elevatorSlotReport`, subtract `farmBookedUnits` as the observation does; in `withFarmSlotReservation`, accept the destination, update only the matching elevator key, and either create the slot for out-of-window days or record the reservation in a separate buyer-scoped structure.
- **Regression, positive:** for one booked delivery, both readouts report the same `farmBookedUnits` and `availableUnits`.
- **Regression, negative:** with no bookings, slots are byte-identical to the NPC-only record.

### NW-15 (Low) - The opening stamp suppresses the day-1 advance

- **Status:** open.
- **Evidence (source-verified):** `createCompetitorArenaState` opens `lastUpdateYearIndex: 0, lastUpdateDay: 1` (lines 166-167) and `advanceCompetitorArenaState` no-ops when the completed clock matches (lines 276-281). `runTick` supplies the pre-advance clock (`tick.ts` lines 94-104), so day 1 never advances; days 2-365 advance once: 364 advances per year.
- **Impact:** a one-day NAV lag for every competitor (about 9 bps for `npc-willow`), and a discrepancy between "365 days" and "365 advances".
- **Exact fix:** leave `lastUpdateYearIndex`/`lastUpdateDay` undefined at opening (or stamp day 0) so the first completed tick advances once, then sets day 1.
- **Regression, positive:** a 365-day run records 365 advances; a day's four phases still record exactly one.
- **Regression, negative:** re-running the tick on the same completed clock remains a no-op.

### NW-16 (Low) - Behaviour and a named standing band are not published on the public row

- **Status:** open.
- **Evidence (source-verified):** `NpcCompetitorState` (`advanced-systems-state.ts` lines 157-171) carries no `behaviour`; `publicCompetitorRows` copies only state fields (`competitor-arena.ts` lines 185-192); `relativeNavRanking` returns no band. `behaviour` is what selects `DAILY_RETURN_BPS`.
- **Impact:** an agent can see `npc-willow`'s NAV move but cannot attribute it to a published behaviour or band.
- **Exact fix:** add `behaviour` (from the catalog definition) and a named standing band to the published row in `publicCompetitorRows`/`competitorArenaSummary`, without changing the underlying state.
- **Regression, positive:** each row names its behaviour and band, and the band matches the numeric standing's bucket.
- **Regression, negative:** the persisted row and state hash are unchanged (publication-only fields).

### NW-17 (Low) - Daily return noise is seed-independent after opening

- **Status:** open.
- **Evidence (source-verified):** the phase-noise key is `${arena.sharedMarketId}:${competitor.id}:${year}:${day}` (`competitor-arena.ts` lines 297-300) and `CompetitorArenaState` stores no run seed. Opening jitter uses the seed, but every daily multiplier sequence is identical across seeds.
- **Impact:** "same seed reproduces the rival" holds, but "different seeds produce different rivals" holds only at the opening mark; the arena's day-to-day variation is a fixed script shared by every run.
- **Exact fix:** store a non-reversible seed token (e.g. `canonicalHash({arenaSeed: seed})`) on `CompetitorArenaState` at creation and include it in the phase-noise key; it is arena state, not a read of live farm state.
- **Regression, positive:** seeds `1` and `3` produce different daily jitter for the same competitor and day while each replays identically.
- **Regression, negative:** with the token absent (legacy state), the key falls back to today's string and hashes are unchanged.
