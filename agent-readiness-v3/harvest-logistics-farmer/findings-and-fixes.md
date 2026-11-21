# Findings and fixes — harvest-logistics farmer (v3)

Severity-ranked findings with exact file/symbol-level fixes. Status: **NEW** = surfaced by this audit; **still-open** = defect present in the current tree; **FIXED** = post-v2 remediation verified working for this scenario. Because this is a new prompt (33), there are no v1/v2 scenario findings to carry forward; the cross-check list at the end maps related conclusions from `agent-readiness-v3/custom-hire-operator-farmer/`.

## Critical

### HL-1 — `bookCustomCrew` accepts `startDay > 365` and crashes the next tick (NEW)

- **Evidence:** `manage_harvest action=crew crewId=CX startDay=400 days=2` returned `OK`; the following `advance_one_day` threw `TypeError: custom crew booking is invalid` at `src/farmbench/engine/state/invariants-extra.ts:835` via `runTick → runScheduler → assertStateInvariants`.
- **Root cause:** `bookCustomCrew` validates only `days >= 1` and `startDay >= clock.day` (`src/farmbench/engine/harvest-logistics.ts:115-122`); the invariant additionally requires `startDay <= 365` (`invariants-extra.ts:832`).
- **Fix:** require `Number.isInteger(startDay) && startDay >= 1 && startDay <= 365` and `Number.isInteger(days) && days >= 1` in `bookCustomCrew` before persisting; align the dispatch schema (fallback JSON `manage_harvest`) so these are typed as bounded integers. Add a dispatcher regression test that asserts rejection and a clean subsequent `advance_one_day`.

### HL-2 — `assignGrainCart` accepts `cartCapacityBu < 1` and crashes the next tick (NEW)

- **Evidence:** `manage_harvest action=cart cartCapacityBu=0` returned `OK`; next tick threw `TypeError: cart assignment is invalid` at `src/farmbench/engine/state/invariants-extra.ts:824`.
- **Root cause:** no lower bound in `assignGrainCart` (`src/farmbench/engine/harvest-logistics.ts:73-104`) while the invariant requires `cartCapacityBu >= 1` (`invariants-extra.ts:819`).
- **Fix:** validate `cartCapacityBu >= 1` (and finite) in `assignGrainCart`; add the same dispatcher regression test.

## High

### HL-3 — Grain carts are not a resource; starvation is advisory (still-open)

- `cartId` is a caller string and `cartCapacityBu` caller-supplied; no cart exists in catalog or state. `starvationRisk` (`src/farmbench/engine/harvest-logistics.ts:85`) is consumed only by `harvestLogisticsAlerts` (`:204`) and the invariant bound (`invariants-extra.ts:820`), never by the scheduler or yield.
- **Fix:** add a real cart fleet to `HarvestLogisticsState`, expose it in `get_action_capacity`/`buildObservation`, validate `cartId` against it, and apply a starvation throughput/yield penalty in `src/farmbench/engine/scheduler/index.ts#runScheduler` or `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`. Also reject non-harvest work orders in `assignGrainCart` (`:79`).

### HL-4 — Straw fate is write-only (still-open)

- `strawFate` appears only in the writer (`harvest-logistics.ts:188`), `field-state.ts:41`, and the status reader (`registry/harvest-logistics.ts:97-101`). No residue/nutrient consumer despite the doc claim in `lat.md/crop-operations.md#Harvest logistics`.
- **Fix:** consume it in `src/farmbench/engine/crop-operations.ts#applyCropWorkOrderCompletion` (or `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`) with bounded fate factors routed through `src/farmbench/engine/soil.ts#applyNutrientFlux`, neutral when absent.

### HL-5 — `manage_harvest crew` bypasses the contractor market (still-open)

- Flat `CUSTOM_CREW_COST_CENTS_PER_DAY = 45,000` (`harvest-logistics.ts:13`); no pool, quote, reputation or work order; no field effect. The functional path is `hire_contractor` (`src/farmbench/tools/registry/machinery.ts:799-1104`).
- **Fix:** call `contractorWeekQuote`/`bookContractor` for `combine_harvest` inside `bookCustomCrew`, store quoted rate and `cancellationPenaltyCents`, and create/queue a harvest work order or stop advertising the booking as harvest work.

### HL-6 — Contractor reputation is never written (still-open)

- Only reads of `getCounterpartyReputation(state, 'contractor')` exist (`machinery.ts:87`, `:790`); no `adjustReputation(..., 'contractor', ...)`. Score stays 50, so `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts:385`) factor is permanently 1.0.
- **Fix:** write reputation on contractor job completion and cancellation in `machinery.ts` (`hire_contractor`, `cancel_contractor_booking`) via `src/farmbench/engine/reputation.ts#adjustReputation`, and pass that score into `bookCustomCrew`. Add a two-week regression that asserts the score and following-week capacity move.

### HL-7 — Coordination has no profit payoff; year stays ~$45k in the red (still-open)

- Probe 4: no-op terminal NAV `22,090,360¢`; cart+straw+crew terminal NAV `22,000,360¢` (exactly −90,000¢ for the crew). No starvation or straw effect exists.
- **Fix:** implement HL-3/HL-4/HL-5 and add a `harvest_logistics_year` reference artifact with a NAV regression. Do not add a logistics bonus constant; the profitability floor needs external calibration data (deferred per `lat.md/agent-readiness.md`).

## Medium

### HL-8 — Duplicate record ids (still-open)

- `id: CART-${orderId}` (`harvest-logistics.ts:90`) and `id: CREW-${year}-${crewId}` (`:152`) collide; probe produced two `CART-WO-001` and two `CREW-0-CREW-X` records. `assertHarvestLogisticsState` (`invariants-extra.ts:809`) does not check uniqueness.
- **Fix:** include cart id/start day or a sequence in the id; add an id-uniqueness assertion.

### HL-9 — No cancel action for harvest-logistics crews (still-open)

- `harvestLogisticsToolEntries` dispatches only cart/crew/straw/status (`registry/harvest-logistics.ts:33-108`); `cancellationPenaltyCents` (`contractor-capacity.ts:343`) is never applied to these bookings.
- **Fix:** add a `cancel` action that removes the record and posts the computed penalty, mirroring `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`.

### HL-10 — Raw vs adjusted contractor quotes (still-open)

- `get_contractor_market` uses raw `contractorWeekQuote` (`machinery.ts:771`) while `hire_contractor` quotes via `contractorAdjustedRemainingPct` (`:1011`, `:1107`); `get_machinery_status` shows adjusted (`:160`).
- **Fix:** apply `contractorContext` in `get_contractor_market` exactly as in `get_machinery_status`.

## Low

### HL-11 — Alert doc mismatch and over-broad starvation alert (still-open)

- `harvestLogisticsAlerts` is documented as covering "overlapping crew windows" (`harvest-logistics.ts:195`) but emits only cart starvation alerts; it fires on any small cart, including non-harvest work orders.
- **Fix:** add crew-overlap alerts or correct the comment; gate cart alerts on harvest orders once HL-3 adds that field.

### HL-12 — Loose argument semantics (still-open)

- `assignGrainCart` accepts any work order (`:79`); `bookCustomCrew` uses raw `days` for overlap (`:129`) but `Math.floor(days)` for cost/record (`:134`, `:155`).
- **Fix:** gate on `operation === 'harvest'`; normalize `days` to an integer once and reuse.

## Verified working (FIXED / no action)

- **G-1:** `manage_harvest` is registered and provider-visible (`src/farmbench/tools/registry/harvest-logistics.ts:20`, `src/farmbench/tools/registry.ts:493`); fallback schema exposes cart/crew/straw args (`src/farmbench/tools/input-schema-fallbacks.json`).
- **G-2:** Cart starvation alerts reach the agent through `buildObservation` (`src/farmbench/engine/observe.ts:938`).
- **G-3:** Crew booking and 25% contractor cancellation post balanced ledger entries and real cash (`harvest-logistics.ts:138`, `machinery.ts:1359`); non-overlap and funding caps hold.
- **G-4:** Scheduler posts fuel/wear through `src/farmbench/engine/scheduler/index.ts:929-956`; a coordinated 365-day run completes without tick error when HL-1/HL-2 inputs are avoided.

## Cross-check against related v3 audit

- `agent-readiness-v3/custom-hire-operator-farmer/findings-and-fixes.md` (NEW-3): contractor reputation never touched by custom-hire actions — independently confirmed here (HL-6).
- Same audit (NEW-2): raw vs adjusted contractor quotes — independently confirmed here (HL-10).
- Same audit (profit baseline): seed 1 reference year loses ~$56k; this audit's no-op seed-1 year loses ~$45k. Both are the same deferred fixed-cost/yield calibration gap (HL-7).
