# Findings and fixes — NPC-competitor benchmark farmer

All findings are **source-verified** from current `src/farmbench` unless a row is
labelled otherwise. No runtime probe was run. Severity is ranked against this
narrow strategy (beat published NPC NAV/standing while sharing arena capacity),
not against the whole engine.

## Ranked findings

| ID | Severity | Finding | Primary symbol owner |
| --- | --- | --- | --- |
| F109-01 / NPC-01 | **High** | NPC contractor-capacity contention is published but never applied to booking | `engine/contractor-capacity.ts#bookContractor`; `runner/competitors.ts#shareArenaCapacity`; `tools/registry/foundation.ts#sharedMarketReport` |
| F109-03 | **Medium** | NPC supply does not move the shared/settlement basis | `runner/competitors.ts#clearSharedMarket`; `tools/registry/logistics.ts#deriveBuyerTerms` |
| F109-05 | **Medium** | Shared elevator is permanently saturated; "a rival fills a slot" is not observable as a change | `engine/competitor-arena.ts#elevatorSlots` / `#competitorBookedUnits` |
| NPC-02 | **Low** | Buyer remaining-capacity readout ignores the NPC occupancy the booking gate enforces | `tools/registry/logistics.ts#remainingReceivingBu` / `#receivingDestinationCapacities` / `#getElevatorMatrixTool`; `tools/registry/observe.ts#getMarketOffersTool` |
| F109-04 | **Low** | `FarmState.contractorCapacityPct` has no writer; the published farm share is derived from a constant | `runner/competitors.ts#shareArenaCapacity` caller at `advanced-systems.ts:2982` |
| F109-06 | **Low** | Farm slot mirror (`farmBookedUnits`) is never released after a booking completes | `tools/registry/logistics.ts#withFarmSlotReservation`; `engine/competitor-arena.ts#elevatorSlots` |
| F109-07 | **Low** | Design doc names a no-caller runner helper as the live tick authority | `lat.md/runner-internals.md:59–61`; `runner/competitors.ts#advanceCompetitorArena` |

Counts: **Critical 0 · High 1 · Medium 2 · Low 4**.

---

### F109-01 / NPC-01 — High — contractor contention published but not applied

**Evidence (source-verified).** `shareArenaCapacity`
(`runner/competitors.ts:223–257`) computes
`farmContractorSharePct = 100/(100+120) = 45.45 %` from the catalog shares
(35+20+55+10). Its only production caller is
`advanced-systems.ts#competitorsTool:2979`, where it scales only the displayed
`remainingCapacityPct` at 3049–3055. The actual booking authority
`engine/contractor-capacity.ts#bookContractor` (363–436) takes no arena input;
`availableCrewDays` (397–400) and `remainingCapacityPct` (390–393) come from
`contractorWeekQuote(seed, service, weekIndex, yearIndex)` plus the farm's own
`bookedCrewDaysForWeek`. Its callers `hire-contractor.ts:716–725` and
`custom-job-market.ts:154` pass no NPC share. Meanwhile
`foundation.ts#sharedMarketReport:928–931, 950–961, 986–989` prints
`contractorSource:'npc_arena'` but unscaled capacity, so `get_competitors`
(45.45 %) and `get_shared_market` (100 %) disagree for the same week. The refusal
notice points to `get_contractor_market` (`hire-contractor.ts:726–732`), not the
arena. This is the still-open item named in the prompt; confirmed at its current
symbol owner.

**Exact fix.**
1. In `engine/contractor-capacity.ts#bookContractor` options (363–374) add
   `arenaContractorSharePct?: number` (clamped to `[0,100]`, default 100), and
   apply it to `remainingCapacityPct` (390–393) and `availableCrewDays` (397–400)
   before the `crewDays <= availableCrewDays` check (401).
2. In `tools/registry/machinery/hire-contractor.ts:714–725` and
   `engine/custom-job-market.ts:135–160`, pass
   `shareArenaCapacity(...).farmContractorSharePct` derived from the persisted
   `state.competitors` arena (reuse the reconstruction at
   `advanced-systems.ts:2955–2978`).
3. In `tools/registry/foundation.ts#sharedMarketReport` (950–961, 986–989)
   multiply `remainingCapacityPct` by the same share so both read tools agree.

**Positive regression scenario.** Arena present with four catalog competitors and
a request sized between 45.45 % and 100 % of the regional pool: `hire_contractor`
returns `CONTRACTOR_UNAVAILABLE`, `get_competitors` and `get_shared_market` quote
the same `remainingCapacityPct`, and the notice names the arena.

**Negative regression scenario.** No competitor catalog (`state.competitors`
undefined, e.g. non-competitor reference runs): share defaults to 100, all
booking results, NAV values and golden hashes are byte-identical to today.

---

### F109-03 — Medium — NPC supply does not move the shared settlement basis

**Evidence (source-verified).** `clearSharedMarket`
(`runner/competitors.ts:162–205`) derives `totalNpcSupplyBu = round(npcAcres ×
0.12)`, `basisImpactPct = min(5, totalSupplyBu/10000 × 0.5)` and
`localBasisCents = -round(basePriceCents × basisImpactPct/100)`. Its only caller
is `advanced-systems.ts:3001`, which publishes it as `sharedMarketClearing` in
`get_competitors`. No sale/settlement path reads it: `deriveBuyerTerms`
(`logistics.ts:355–384`) builds basis solely from
`(standing-70) × BUYER_BASIS_CENTS_PER_STANDING_POINT` (2), and
`elevatorBuyerAlternatives` (479–519) uses that term or the channel default. The
per-bushel price is `marketPrice + premium + basis`, and NPC occupancy affects
`queuedBu`/idle cost (484–517) but not that price. Also note the clearing call
passes `elevatorCapacityBu = summary.elevatorCapacityUnits = 35000` (7 slots)
while delivery gates use a single-day capacity of 5000 (logistics.ts:111,
678) — the units are inconsistent.

**Exact fix.**
1. Add a `sharedBasisCentsPerBu?: number` input to
   `tools/registry/logistics.ts#deriveBuyerTerms` (355–384) and add it to the
   derived `basisCentsPerBu` for each channel, with
   `engineBuyerTermsOverrides` (324–345) retaining precedence.
2. Source it from `clearSharedMarket(...).localBasisCents` using a **single-day**
   `elevatorCapacityBu` (5000) at `advanced-systems.ts:3001–3005`, and thread it
   into `rankHaulDestinations` (434–528) / `getElevatorMatrixTool.invoke`
   (799–935) so `destinations[].basisCentsPerBu` and the settlement ticket reflect
   it. Alternatively, if the regional basis is intentionally uninfluenced,
   delete the "NPC-shared market clearing price" claim from
   `advanced-systems.ts:2945–2946` and `lat.md/events-markets.md:41,45`.

**Positive regression scenario.** Arena with 2,000 NPC acres and a farm shipping
all its bushels so combined supply reaches 100,000 bu: `basisImpactPct` hits the
5 % cap, so `localBasisCents = -25` on a 500 c/bu quote and
`get_elevator_matrix` / `settle_elevator` net price is 25 c/bu lower.

**Negative regression scenario.** No arena or zero combined supply: `basisImpactPct
= 0`, `localBasisCents = 0`, and all quote/settlement numbers match today.

---

### F109-05 — Medium — elevator arena is permanently saturated

**Evidence (source-verified).** `elevatorSlots` (`competitor-arena.ts:110–150`)
sets `bookedUnits = min(5000, Σ competitorBookedUnits)` with catalog shares
35/20/55/10 → `competitorBookedUnits` 1750/1000/2750/500 → sum 6000 → booked
5000 on every one of the 7 regenerated slots, every day of the year. Thus
`availableUnits` is always 0 and `get_elevator_slots` never shows a changing
occupancy. `get_competitors.sharedMarketClearing` shows `elevatorQueueBu`
constant too. The historical sales-readiness audit made the same observation
(**historical** lead; current symbol/values re-derived here).

**Exact fix.** In `engine/competitor-arena.ts#elevatorSlots` (117–124, 129–149):
bound the aggregate to a fraction of capacity (e.g.
`Math.min(Math.round(ELEVATOR_DAILY_CAPACITY_UNITS * 0.6), declaredUnits)`) and/or
assign each slot only its rotating owner's `bookedUnits` rather than the total,
with a bounded `competitorJitter(arena:owner:year:day)` term. Keep the invariant
`0 ≤ bookedUnits ≤ capacityUnits` (`invariants-advanced-systems.ts:724–743`).

**Positive regression scenario.** Across consecutive days, at least one slot has
`0 < availableUnits < capacityUnits` and `elevatorBookedUnits` changes; the alert
at `observe-alerts.ts:3268–3282` fires only when a slot truly fills.

**Negative regression scenario.** All catalog `contractor_capacity_pct = 0`:
`bookedUnits = 0` on every slot, all deliveries to `elevator` succeed, invariants
still pass and no arena NAV adjustment is booked.

---

### NPC-02 — Low — buyer remaining capacity ignores NPC occupancy that the gate enforces

**Evidence (source-verified).** `schedule_delivery` refuses with `SLOT_FULL`
when `booked + npcBooked + bushels > capacityBu` (`logistics.ts:677–692`), where
`npcBooked = competitorQueueBuForDay(state, dueDay) = 5000`. But
`logistics.ts#remainingReceivingBu` (151–166) subtracts only
`bookedDeliveryBu` — the farm's own bookings — so `get_elevator_matrix` reports
`elevator.remainingCapacityBu = 5000` (catalog 5000 − farm 0) while booking the
same 5000-key returns `SLOT_FULL`. `receivingDestinationCapacities` (174–189) and
`destinations[].remainingCapacityBu` (927–931) inherit the omission even though
the same matrix publishes `npcBookedBu:5000` at 901. Separately,
`observe.ts#getMarketOffersTool` (1716–1766) publishes `deliverySlotsByBuyer`
from the static catalog `channel.delivery_slots` (1748–1750), with no occupancy.
The prompt lists this item as still open; current source confirms the gap at
these current symbols. (The per-bushel quote path *is* fixed:
`elevatorBuyerAlternatives` adds `occupancyShare` to `queuedBu` at 484–517 — that
sub-path is resolved and not re-reported as open.)

**Exact fix.** In `tools/registry/logistics.ts#remainingReceivingBu` (151–166),
subtract `Math.max(0, competitorQueueBuForDay(state, state.clock.day))` alongside
`bookedDeliveryBu`; let `receivingDestinationCapacities` (174–189) and
`getElevatorMatrixTool.destinations[].remainingCapacityBu` (927–931) inherit it.
In `tools/registry/observe.ts#getMarketOffersTool` (1748–1750) replace static
`channel.delivery_slots` with the occupancy-aware value or add
`npcOccupiedBu`/`availableSlotsByBuyer` derived from the same gate.

**Positive regression scenario.** With NPC occupancy 5000, `get_elevator_matrix`
shows `elevator.remainingCapacityBu = 0`, `coop_contract = 1000`,
`processor = 3000`, and `schedule_delivery` accepts exactly those amounts.

**Negative regression scenario.** Empty arena: `competitorQueueBuForDay = 0`,
all `remainingBu` values equal today's static capacities, and
`get_elevator_matrix` stays read-only with unchanged ticket lines.

---

### F109-04 — Low — farm contractor-capacity field has no writer

**Evidence (source-verified).** `state.contractorCapacityPct` is read at
`advanced-systems.ts:2982` (`?? 100`), `market-system.ts:808`, `shop.ts:730–732`,
and bounded at `invariants-advanced-systems.ts:234–237`; grep of `src/farmbench`
found no assignment anywhere. So the published 45.45 % farm share is derived from
the fallback constant 100, not an authoritative farm capacity.

**Exact fix.** Write the field once in `engine/facade.ts#createRun` after
`applyRunConfigToState` (196) and before `assertStateInvariants` (218), from
`capacityResourcesForState` / payroll; or remove the field and derive it at all
three readers from `capacityResourcesForState`. Add a writer assertion in
`invariants-advanced-systems.ts` if the field is retained.

**Positive regression scenario.** A run with farm capacity 60 yields published
farm share `60/(60+120) = 33.33 %`, and `get_competitors` / bookings agree.

**Negative regression scenario.** Field absent: current `?? 100` path is kept,
so existing reference artifacts and golden hashes do not move.

---

### F109-06 — Low — farm slot mirror never released

**Evidence (source-verified).** `withFarmSlotReservation`
(`logistics.ts:300–321`) increments `slot.farmBookedUnits` on booking;
`elevatorSlots` (`competitor-arena.ts:143–146`) only clamps the stored value and
never decrements it. Grep found no other writer. After a load is delivered or a
work order cancelled, the slot still reports the reservation, so `availableUnits`
(`observe-views.ts:1960–1963`) and `elevatorSlotReport.availableUnits`
(`foundation.ts:1032`) under-report free capacity for the rest of the season.

**Exact fix.** Add `releaseFarmSlotReservation(state, day, yearIndex, bushels)`
beside `withFarmSlotReservation` (`logistics.ts:300–321`), clamping to
`Math.max(0, farmBookedUnits - bushels)`, and call it from the delivery
completion/cancellation branch of the work-order settlement path that owns
`delivery` items (the same state that writes `state.scheduled`), keeping the
`elevatorSlots` clamp as defence in depth.

**Positive regression scenario.** Book 1,000 bu to `SLOT-<Y>-<D>`, then complete
the haul: `farmBookedUnits` returns to 0 and `availableUnits` recovers by 1,000.

**Negative regression scenario.** No completion event: stored values and the
`farmBookedUnits ≤ capacityUnits` invariant are unchanged from today.

---

### F109-07 — Low — doc names a no-caller helper as the live tick authority

**Evidence (source-verified, plus committed-artifact doc).**
`lat.md/runner-internals.md:59–61` says "`advanceCompetitorArena` moves every NPC
one deterministic market day" and cites `runner/competitors.ts#advanceCompetitorArena`.
That helper (94–134) uses a different return formula
(`base + strength × volatile/10`) and has **no live caller** (grep: only its
definition, `createNpcArena`/`advanceNpcs` aliases and re-exports). The live tick
is `engine/competitor-arena.ts#advanceCompetitorArenaState` (266–334) via
`dispatcher.ts#createSession:450–454` and `facade.ts#endPhase:311–313`, with
`DAILY_RETURN_BPS` plus custom-work/capacity/jitter terms. Per the prompt, a
helper without a live caller is not an implemented loop.

**Exact fix.** Update `lat.md/runner-internals.md:59–61` to name
`engine/competitor-arena.ts#advanceCompetitorArenaState` as the live authority and
mark `runner/competitors.ts#advanceCompetitorArena` / `#createCompetitorArena` as
published helpers with no production caller (or remove them from the public API
manifest `src/farmbench/api-manifest.json` after checking importers). No source
behaviour change.

**Positive regression scenario.** Every symbol cited as the arena tick in the doc
has a live caller traceable to `dispatcher.ts` or `facade.ts`; a doc-to-source
check resolves the name.

**Negative regression scenario.** Engine output unchanged: replaying the same
seed/ruleset/opening/horizon produces identical arena hashes and NAV.

---

## Resolved since prior audit

These were explicitly resolved in the prompt's post-remediation notes and are
**confirmed current**, so they are **not** reported as open above:

1. **Live tick wired into dispatcher/facade.** `dispatcher.ts#createSession`
   (450–454), `facade.ts#endPhase` (311–313), `engine/systems.ts#createStandardSystems`
   (201–202) and `tick.ts#CANONICAL_SYSTEM_ORDER:39`. Source-verified.
2. **Elevator-slot contention enforced in delivery gates.**
   `logistics.ts#competitorQueueBuForDay` (283–291) is consumed at 469, 560, 677,
   1347, 1357 and 1391; `withFarmSlotReservation` mirrors farm bookings. Source-verified.
3. **Relative rank kept out of official score and board.** `scoring.ts#scoreFarmRun`
   uses `-bps` of arena occupancy via `#npcCapacityNavAdjustmentCents` (1250–1266,
   1317–1338), never `relativeNavRanking`; the leaderboard is built from scored
   attempt manifests (`season/reports.ts:264`, `runner/results.ts#buildLeaderboard`).
   Source-verified.
4. **F109-02 canonical `DAILY_RETURN_BPS`.** One definition at
   `competitor-arena.ts:41–47`, re-exported by `runner/competitors.ts` (13, 18–19)
   and `validity/competitors.ts:17`. Source-verified.
5. **Per-bushel quote now reflects NPC occupancy (historical sales audit item).**
   `elevatorBuyerAlternatives` adds `occupancyShare` to `queuedBu`
   (`logistics.ts:484–517`), so the old "price untouched by occupancy" claim is
   resolved for the queue/idle-cost line; the remaining basis gap is F109-03 and
   the remaining per-buyer-capacity gap is NPC-02. Source-verified.

The still-open item the re-audit guard asked to confirm at its current symbol
owner is **F109-01 / NPC-01**, confirmed above at
`engine/contractor-capacity.ts#bookContractor`.

## Evidence-class discipline

- Every "source-verified" row was read from current `src/farmbench` files or
  current catalog JSON in this audit.
- `lat.md`, `README.md`, `CHANGELOG.md` and catalog JSON are cited as
  **committed-artifact** statements of intent, not as proof of current runtime.
- Prior reports under `prompt_results/` were treated as **historical** leads only.
- No **runtime-probed** evidence exists in this report: no tests, no check chain,
  no dispatcher probe, no live provider.
