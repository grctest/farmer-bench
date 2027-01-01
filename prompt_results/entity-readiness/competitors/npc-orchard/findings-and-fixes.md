# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/plan-prompt/competitor-02-npc-orchard.md`.

Method: static source verification. All findings below are **source-verified**. No runtime probe, `bun test`, or live provider run was performed, and no source file was modified by this audit. The three resolved remediation areas named in the prompt (dead farm-NAV lever, unwired runner helpers, and single-owner/zero-occupancy arena) are treated as resolved and are not re-reported.

## Summary

| Id | Severity | Evidence class | Finding |
|---|---|---|---|
| [NO-09](#no-09) | High | `source-verified` | Shared-market pressure is a read-only projection and never changes agent basis or settlement |
| [NO-10](#no-10) | High | `source-verified` | `get_shared_market` returns conflicting contractor capacity rows that disagree on NPC occupancy |
| [NO-11](#no-11) | Medium | `source-verified` | The relative-NAV occupancy adjustment is unreachable through the live `get_competitors` path |
| [NO-12](#no-12) | Medium | `source-verified` | Per-owner elevator bookings exceed the pooled slot booking when the roster is capacity-capped |
| [NO-13](#no-13) | Medium | `source-verified` | Daily slot refresh and one haul path mirror non-elevator deliveries into shared elevator reservations |
| [NO-14](#no-14) | Low | `source-verified` | `npc-orchard`'s 180 acres are inconsistent with its only 160-acre starting parcel |
| [NO-15](#no-15) | Low | `source-verified` | The annual NPC NAV return band is registered but not exposed through `get_competitors` |
| [NO-16](#no-16) | Low | `source-verified` | Competitor opening economics has no debt field despite the staged contract naming cash, debt and NAV |
| [NO-17](#no-17) | Low | `source-verified` | `scoreFarmRun` applies one basis's NPC occupancy adjustment to both terminal holding and forced marks |

---

## NO-09

**Severity:** High  
**Evidence class:** `source-verified`

**Finding.** `npc-orchard`'s acres and the four-row roster produce a `totalNpcSupplyBu` and `localBasisCents` only inside the pure function `src/farmbench/runner/competitors.ts#clearSharedMarket`. The function explicitly returns `projection: true` and has no engine or settlement caller: `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` calls it for display at lines 3150-3155, while `src/farmbench/engine/markets.ts#stepMarketPrices` and `src/farmbench/engine/market-system.ts#createMarketSystem` never consume its result. As a result, NPC acreage does not move the agent's realised grain basis or `sell_spot` / `settle_elevator` settlement prices.

**Why it matters.** This is the central gap between a live shared-market competitor and a decorative NAV row. The entity can affect contractor and elevator gates, but the "acres and demand move the market basis" part of the audit question is not satisfied.

**Exact fix.**
- Add deterministic, bounded NPC supply/pressure fields to the persisted arena state (for example `npcSupplyBuByCrop` and `marketPressureBps` on `CompetitorArenaState` in `src/farmbench/engine/state/advanced-systems-state.ts`).
- Compute those fields from the catalog roster and completed clock in `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaOneDay` (using the existing `clearSharedMarket` supply formula or an equivalent seeded calculation). Do not add any reading of private farm inventory or cash.
- Consume the persisted pressure term in `src/farmbench/engine/markets.ts#sellSpotLot` or `src/farmbench/engine/market-system.ts#createMarketSystem` when pricing shared elevator/spot grain, and include the same term in `get_shared_market`'s clearing readout. Keep the adjustment finite, bounded and based on shared public data only.
- If the project decides that NPCs are intended to be advisory-only, remove the "competitors occupy the same market" claim from the design contract; this audit treats the current contract as requiring a real basis effect.

**Positive regression scenario.** With a fixed seed and identical farm state, run a `schedule_delivery`/`sell_spot` path with the shipped `npc-orchard` roster versus a fixture with the roster removed. The settled price or local basis must differ in the documented direction, and re-running the same seed must reproduce the same result.  
**Negative regression scenario.** An arena with zero competitors must yield exactly the pre-existing price/basis path; calling the arena tick twice at the same completed clock must not apply market pressure twice.

---

## NO-10

**Severity:** High  
**Evidence class:** `source-verified`

**Finding.** `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` computes `npcBookedSharePct` at lines 982-985 and correctly passes it into `contractorAdjustedRemainingPct` for the eight `contractor.weeks` rows (lines 1004-1008). The top-level `contractorCapacity` array for all services in the same payload omits that argument at lines 1041-1044. For the default `plant` query, the same service and current week therefore appear twice in one result with two different `remainingCapacityPct` and `quotedRateCents` values. The `get_contractor_market` and `get_competitors` paths use `contractorContext` and do include the NPC share.

**Why it matters.** The public agent surface gives contradictory capacity and rate quotes for the shared contractor pool. Since the NPC share is 54.55% with the shipped roster (orchard contributes 20 of the 120 percentage points), the top-level row overstates farm capacity and understates the quote.

**Exact fix.** In `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`, pass `npcBookedSharePct` into the `contractorAdjustedRemainingPct` call at lines 1041-1044. Prefer replacing both repeated blocks with one shared per-service/week helper that calls `contractorContext` so `get_shared_market`, `get_contractor_market`, and `get_competitors` cannot drift.

**Positive regression scenario.** On a fixed seed with the shipped arena, invoke `get_shared_market` with `service: "plant"`; assert the current-week `contractorCapacity` row equals the first `contractor.weeks` row and equals the corresponding `get_contractor_market` quote. Also assert both are lower than the empty-arena quote.  
**Negative regression scenario.** With `state.competitors` absent, invoke `get_shared_market` for a service; the NPC share must be zero and the two blocks must remain equal without turning into a negative capacity.

---

## NO-11

**Severity:** Medium  
**Evidence class:** `source-verified`

**Finding.** `src/farmbench/runner/competitors.ts#relativeNavRanking` calls `npcCapacityNavAdjustmentForArena(arena, farmNavCents)` at lines 292-293, but its `arena` is a `CompetitorArena` whose interface (lines 42-50) has no `elevatorSlots`. The live `competitorsTool` constructs exactly such an arena at `src/farmbench/tools/registry/advanced-systems.ts:3079-3102` and passes it to `relativeNavRanking` at lines 3156-3159. `npcCapacityOccupancyRatio` therefore sees `arena.elevatorSlots === undefined` and returns 0 (`src/farmbench/engine/competitor-arena.ts:36-45`). The farm row in `relativeNavRows` is raw `computeNav(state).total`, while `navFor`, `get_nav_breakdown`, and `scoreFarmRun` include the occupancy adjustment.

**Why it matters.** Agents can see two different farm NAVs for the same state, and the relative ranking can change because the intended arena charge is silently absent.

**Exact fix.** Make the relative path receive the full `CompetitorArenaState` or add an optional `elevatorSlots` field to `CompetitorArena` and populate it from `state.competitors` in `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`. Then compute the farm row from one explicitly named NAV authority (raw `computeNav` plus one documented `npcCapacityNavAdjustmentForArena` call). Do not apply a second adjustment when the caller passes an already adjusted NAV.

**Positive regression scenario.** On a fixed-seed state with populated `elevatorSlots` (occupancy > 0), invoke `get_competitors`; the farm row's `navCents` must equal `navFor(state, 'holding').cents` and the total in `get_nav_breakdown`, while each NPC row stays unchanged.  
**Negative regression scenario.** With no arena or with zero booked elevator units, the farm relative row must equal raw `computeNav(state).total`; re-invoking at the same state must not change it.

---

## NO-12

**Severity:** Medium  
**Evidence class:** `source-verified`

**Finding.** In `src/farmbench/engine/competitor-arena.ts`, private `elevatorSlots` builds `ownerBookedUnits` from each competitor's published percentage (lines 265-268) and separately computes the shared `bookedUnits` through `competitorElevatorQueueUnits` (lines 272-276). With the shipped catalog, owner shares sum to 6,000 bu/day, while the shared booking is capped at 4,000 bu/day because 1,000 bu is reserved for the farm. The persisted slot carries `bookedUnits: 4000` but `owners` rows totalling 6,000; `competitorArenaSummary` also reports the uncapped owner totals (lines 378-394) while its slot totals are capped.

**Why it matters.** The "per-owner" contention table overstates every competitor's actual booked volume: `npc-orchard` shows 1,000 nominal owner bu while the pooled NPC occupancy is capped at 4,000 bu/day across all four owners. This undermines the shared-arena audit trail.

**Exact fix.** Allocate the capped `bookedUnits` across the owner list proportionally with deterministic largest-remainder rounding (a purpose-built integer helper in `src/farmbench/engine/competitor-arena.ts`). Store those allocated amounts in `owners` and make `competitorArenaSummary.bookedUnitsByOwner` derive its shares from the allocated slot data rather than re-summing raw percentages.

**Positive regression scenario.** For the shipped catalog, assert every slot's `sum(owners.bookedUnits) === slot.bookedUnits` and that `npc-orchard`'s allocated owner volume is its proportional share of 4,000 bu. Assert summary per-owner shares sum to 100% of the capped pool.  
**Negative regression scenario.** With a single competitor whose share fits inside the cap, its owner booking must equal the pooled booking; with no competitors, owner rows and pooled booked units must both be zero.

---

## NO-13

**Severity:** Medium  
**Evidence class:** `source-verified`

**Finding.** Private `advanceCompetitorArenaOneDay` mirrors farm `delivery` reservations into shared elevator slots by iterating every `state.scheduled` row whose `kind` is `delivery` and summing its quantity (lines 515-524). It does not filter on `item.productId` or shared-elevator destination. Separately, `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` calls `withFarmSlotReservation` at lines 820-828 without the `dest` argument; the destination guard in `withFarmSlotReservation` at lines 352-356 therefore does not filter those reservations. A processor, co-op, florist or other non-elevator delivery can consequently appear in `farmBookedUnits` on the shared elevator slot.

**Why it matters.** The public `get_elevator_slots` report and the observation `elevator` slice can show phantom elevator occupancy from other receiving bands. The `schedule_delivery` gate itself remains destination-filtered through `bookedDeliveryBu`, so this is an observability/invariants defect rather than an accepted-booking bypass.

**Exact fix.** Export one destination predicate alongside `SHARED_ELEVATOR_RECEIVING_KEYS` (or derive it from `canonicalDeliveryDest`) and filter both `advanceCompetitorArenaOneDay`'s scheduled scan and `scheduleHaulBooking`'s call accordingly. Pass the real `dest` into `withFarmSlotReservation` at lines 822-827. Also verify that only bushel-unit elevator quantities are mirrored; flower bunch bookings must not count as bushels.

**Positive regression scenario.** Schedule 100 bu to `processor` and 100 bunches to `florist_direct`, then run an arena refresh; neither booking may appear in shared elevator `farmBookedUnits`. Schedule 100 bu to `elevator`; that booking must still appear in the shared slot and survive a daily refresh.  
**Negative regression scenario.** Existing shared-elevator reservations must remain intact, and a future-day booking outside the seven-day rolling window must not be lost or double-counted.

---

## NO-14

**Severity:** Low  
**Evidence class:** `source-verified`

**Finding.** The catalog row declares `acres: 180` but its only `starting_parcel_ids` entry is `hill_quarter_160`, whose parcel catalog acreage is 160. All four competitor rows also name the same starting parcel. `get_competitors` resolves starting parcels from catalog data and publishes both `acres: 180` and `startingParcelAcres: 160` on the same row.

**Why it matters.** The identity described in Stage 1 is ambiguous: it is not clear whether 180 is operated acreage with 20 leased acres or whether the parcel list is only illustrative. Every competitor claiming the same parcel compounds the ambiguity.

**Exact fix.** In `src/farmbench/catalog/data/competitors/competitors.json`, either align `npc-orchard.acres` with the owned starting-parcel sum or add an explicit operated-versus-owned acreage field, and assign each NPC a distinct, reference-valid starting parcel (or rename `starting_parcel_ids` to a clearly illustrative field). Add a loader check in `src/farmbench/catalog/loader.ts#assertCompetitorReferences` that rejects a starting-parcel total greater than the declared `acres`.

**Positive regression scenario.** A catalog fixture with coherent starting parcels passes `loadCatalogBundle`, and `get_competitors` publishes coherent owned acreage for the orchard.  
**Negative regression scenario.** A fixture where starting parcels exceed the competitor's declared acres must fail catalog loading; an empty starting-parcel list may still load if the model explicitly permits non-parcel acreage.

---

## NO-15

**Severity:** Low  
**Evidence class:** `source-verified`

**Finding.** `NPC_ANNUAL_NAV_RETURN_BAND_BPS` is exported at `src/farmbench/engine/competitor-arena.ts:118-121` and the range is registered provisionally at `src/farmbench/catalog/provisional.ts:585-593`, but `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` never exposes it. The `get_competitors` row also carries no provenance/source-confidence fields. Stage 1 asks for the row's "published bands".

**Why it matters.** An agent can see an NPC's current NAV but cannot tell what annual return range the model claims to support or whether the row is an estimate/low-confidence provisional value.

**Exact fix.** Add `navReturnBandBps: NPC_ANNUAL_NAV_RETURN_BAND_BPS` and the definition's provenance fields to the `get_competitors` response (or to each row), sourced from `NPC_ANNUAL_NAV_RETURN_BAND_BPS` and `context.catalog.competitors`. Keep the fields absent/`null` when no arena is present rather than presenting zero.

**Positive regression scenario.** With the shipped catalog, `get_competitors` includes the annual band `-5000..35000` bps and the orchard's `estimate`/`low` provenance; the numbers match the exported constant and catalog row.  
**Negative regression scenario.** With no arena, the band is either omitted or explicitly `null`; the tool must not claim a calculated band for an empty roster.

---

## NO-16

**Severity:** Low  
**Evidence class:** `source-verified`

**Finding.** The stage contract names cash, debt and NAV for `competitorOpeningEconomics`, but the function (`src/farmbench/engine/competitor-arena.ts:163-185`) returns only `noise`, `navCents`, `standing` and `cashCents`, and `NpcCompetitorState` (`src/farmbench/engine/state/advanced-systems-state.ts:158-171`) has no debt field. The design document `lat.md/events-markets.md#Supply shocks and competitors` describes opening NAV, standing and cash only, so this may be a specification mismatch rather than an engine omission.

**Why it matters.** The audit cannot verify the promised cash/debt/NAV opening without knowing whether debt is intentionally out of scope. A `debtCents: 0` interpretation would be an invented figure if the model deliberately uses gross cash as the only balance-sheet field.

**Exact fix.** Choose one authority: either add an optional `debtCents` to `NpcCompetitorState` and derive it from the seed/definition in `competitorOpeningEconomics` (and publish it in `get_competitors`), or explicitly limit the audit/design contract to NAV, cash and standing and drop the debt claim. The first option should keep the field optional so existing state hashes are unaffected when it is absent.

**Positive regression scenario.** If debt is added, the same seed reproduces the same opening debt, and `get_competitors` returns a non-negative debt value without reading farm state.  
**Negative regression scenario.** If debt remains out of scope, the opening payload must omit it or label it `notReported`; the engine must not fabricate zero debt as if it were a measured balance.

---

## NO-17

**Severity:** Low  
**Evidence class:** `source-verified`

**Finding.** `src/farmbench/engine/scoring.ts#scoreFarmRun` chooses one `terminalBasis` (`resolvedOutcome === 'completed' ? terminalHolding : terminalForced`), computes `terminalAdjustment` from that basis at lines 1439-1442, and applies the same cent amount to both `adjustedTerminalHolding` and `adjustedTerminalForced` at lines 1451-1458. Because the occupancy adjustment is a percentage of NAV and holding and forced totals differ, the unselected basis carries an adjustment computed from the wrong basis. `get_nav_breakdown` computes each basis's adjustment separately through `withNpcCapacityAdjustmentForState`.

**Why it matters.** The official selected basis is correct, but audit evidence exposes a forced holding/forced pair that does not agree with the dedicated NAV reader, and a later use of the unselected basis would carry a small mispricing.

**Exact fix.** Compute `holdingAdjustment` from `terminalHolding.total` and `forcedAdjustment` from `terminalForced.total`, apply each to its own basis, and keep the existing `openingAdjustment = 0` rule. Then select `terminal` from the adjusted pair using `resolvedOutcome`.

**Positive regression scenario.** On a state with a populated arena, `scoreFarmRun(...).terminalHolding.total` and `.terminalForced.total` equal the corresponding `withNpcCapacityAdjustmentForState(computeNav(...))` / `withNpcCapacityAdjustmentForState(forcedLiquidationBreakdown(...))` totals (accounting for the terminal outcome selection).  
**Negative regression scenario.** With no arena or zero occupancy, neither basis changes and the existing opening/terminal hash behaviour remains identical.

---

## Verification follow-up

The proposed fixes are source-level recommendations only; this audit did not apply them. A fixed-seed dispatcher replay (seed `orchard-audit-2026`, ruleset `realism_v1`, 365 days / 1,460 ticks) is required before upgrading any stage to "Fully functional" or making runtime NAV/price claims.


---

## Implementation status

Implemented and verified on 2026-12-31 against the current tree. Every finding below is either enforced by source plus a targeted regression test, or was already fixed in the tree before this pass (and is now covered by a regression test). No finding is left as a follow-up.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| NO-09 | High | Implemented and verified | `src/farmbench/engine/competitor-arena.ts#npcMarketSupplyBuByCrop`, `#npcMarketPressureBpsForSupply`, `#npcMarketPressureBpsByCrop`, `#npcMarketPressureBps`, `#createCompetitorArenaState`, `#advanceCompetitorArenaOneDay`; `src/farmbench/engine/state/advanced-systems-state.ts#CompetitorArenaState`; `src/farmbench/engine/markets.ts#stepMarketPrices` (optional per-crop pressure argument); `src/farmbench/engine/market-system.ts#createMarketSystem`; `src/farmbench/runner/competitors.ts#clearSharedMarket`; `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`; `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-09`): market close price with shipped roster is lower than empty arena, repeated same completed clock is idempotent, `get_competitors.sharedMarketClearing` and `get_shared_market` expose the bounded negative pressure term and a lower local basis. |
| NO-10 | High | Implemented and verified (already enforced in tree) | No source change required in this pass: `sharedMarketReport` already passes `npcBookedSharePct` into both `contractorCapacity` and `contractor.weeks` through `contractorAdjustedRemainingPct` | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-10`): top-level `contractorCapacity` row equals `contractor.weeks[0]` and the `get_contractor_market` quote, and is lower than the empty-arena quote. |
| NO-11 | Medium | Implemented and verified | `src/farmbench/runner/competitors.ts#CompetitorArena` (added optional `elevatorSlots`); `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (populates `elevatorSlots` from `state.competitors`, uses `computeNav(state, undefined, state)` as the raw base before the single occupancy adjustment) | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-11`): farm `relativeNavRows` entry equals `navFor(state, 'holding').cents` and `get_nav_breakdown.totalCents`; empty arena equals raw `computeNav(...).total`. |
| NO-12 | Medium | Implemented and verified | `src/farmbench/engine/competitor-arena.ts#allocateBookedUnits`, `#elevatorSlots`, `#competitorArenaSummary` | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-12`): every slot's owner bookings sum to `slot.bookedUnits`, summary owners reconcile to the capped pool and shares sum to 100%, single/empty rosters behave; updated `tests/unit/engine/enh-competitor-arena-authority.test.ts` summary contract. |
| NO-13 | Medium | Implemented and verified | `src/farmbench/engine/competitor-arena.ts#SHARED_ELEVATOR_RECEIVING_KEYS`, `#isSharedElevatorReceivingKey`, `#advanceCompetitorArenaOneDay` (filters `unit === 'bu'` and shared-elevator receiving keys); `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (passes `bookingDest` to `withFarmSlotReservation`), `#competitorQueueBuForDay`, `#withFarmSlotReservation` use the engine predicate | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-13`): elevator booking mirrors 100 bu; processor haul and coop_contract delivery do not; manual processor/florist rows survive a daily refresh without entering `farmBookedUnits`. |
| NO-14 | Low | Implemented and verified | `src/farmbench/catalog/data/competitors/competitors.json` (distinct starting parcels per competitor); `src/farmbench/catalog/loader.ts#assertCompetitorReferences` (rejects owned parcel acreage above declared acres); `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` publishes `ownedAcres` alongside `operatedAcres`/`startingParcelAcres` | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-14`): parcels are distinct, owned acres fit operated acres, and a catalog bundle over-claiming parcel acreage fails `buildCatalogBundle`; updated `tests/unit/entity-readiness/competitors-elevator-queue.test.ts` starting-parcel assertion. |
| NO-15 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (`navReturnBandBps` from `NPC_ANNUAL_NAV_RETURN_BAND_BPS`, per-row `provenance` from catalog definitions) | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-15`): band equals `{min:-5000,max:35000}`, orchard provenance is `estimate`/`low`, and an absent arena returns `null`. |
| NO-16 | Low | Implemented and verified | `src/farmbench/engine/competitor-arena.ts#COMPETITOR_OPENING_DEBT_PCT`, `#competitorOpeningEconomics` (deterministic `debtCents`), `#competitorState`; `src/farmbench/engine/state/advanced-systems-state.ts#NpcCompetitorState` (optional `debtCents`); `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitor`; `src/farmbench/runner/competitors.ts#CompetitorFarm`/`#competitorFarm`; `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-16`): same seed reproduces non-negative debt and `get_competitors` publishes it. |
| NO-17 | Low | Implemented and verified (already enforced in tree) | No source change required in this pass: `scoreFarmRun` already computes each basis adjustment from its own total (`adjustedTerminalHolding`/`adjustedTerminalForced`) | `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (`NO-17`): both terminal bases equal their own raw `computeNav`/`forcedLiquidationBreakdown` total plus that basis's occupancy adjustment; empty arena is unchanged. |

### Intentional behaviour changes

- The market evening close now applies a bounded, deterministic per-crop NPC local-basis discount derived from the public roster (for the shipped catalog: corn -216 bps, soybean -193 bps, wheat -53 bps, pumpkin -23 bps, alfalfa/canola -8 bps), exposed as `npcSupplyBuByCrop` / `marketPressureBps` on `CompetitorArenaState`. A zero-competitor arena yields exactly the pre-existing price path.
- Opening `CompetitorArenaState` now persists `npcSupplyBuByCrop`, `marketPressureBps`, per-row `debtCents`, and allocated per-slot `owners`. This changes opening state hashes and subsequent price paths for competitor-enabled runs.
- Competitor catalog `starting_parcel_ids` are now distinct per NPC and bounded by declared operated acreage; the competitor catalog hash therefore changes.

### Stale comparable artifacts (not regenerated)

Per the task constraints these were not regenerated; they are expected to be stale until the repository regenerates them:

- `tests/golden/canary-hashes.ts` — `NOOP_GOLDEN_CATALOG_HASH` (catalog change), `NOOP_GOLDEN_INITIAL_STATE_HASH` (arena fields), and the sampled price/state hashes (market pressure).
- Reference-year and API manifest artifacts produced by `bun run reference:year` / `bun run api:manifest` if they embed state hashes or the competitor catalog hash.

Comparability impact: runs with competitors now have a lower grain basis and different scaffolded opening state; the official scoring mechanics are unchanged, and runs without competitors are byte-identical for market pricing.
