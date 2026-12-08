# NPC competitor `npc-willow` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-04-npc-willow.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established. -> Partially functional technically; economic result not established.**

The catalog row, seeded opening, daily tick, contractor share, queue hook and relative-NAV reporting are all live in current source (re-verified below), but the shared elevator slot rows misattribute the aggregate NPC booking to one cycled owner and are saturated at 100% occupancy every day (NEW-01), and the farm reservation mirror silently drops bookings outside the rolling 7-day window (NEW-02). The economic result still needs a seeded run.

Catalog row: `npc-willow`, "Willow Creek Apiary", 60 acres, NAV 52,000,000c (`starting_nav_cents`), crops alfalfa/canola, crew 1, 2 machines, contractor capacity 10%, `conservative` (`src/farmbench/catalog/data/competitors/competitors.json:44-56`). The smallest NPC: it has the smallest declared contractor share (10% = 500 bu/day, 8.33% of declared units) - but the shared slot row labelled `npc-willow` shows the same capped aggregate as every other NPC (NEW-01), so "smallest" is only visible in `bookedUnitsByOwner`, never in the elevator slots.

Arena evidence is shared and verified for `npc-hansen`: live tick system (`src/farmbench/engine/facade.ts:197-205`, `315-318`; `src/farmbench/runner/dispatcher.ts:418-422`), opening economics (`src/farmbench/engine/competitor-arena.ts:57-79`), summary through `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts:2415-2520`), `competitorQueueBuForDay` contention (`src/farmbench/tools/registry/logistics.ts:289-297`), and 20 bps capacity pricing only while the arena is live (`src/farmbench/engine/scoring.ts:987-1003`) - always the full -20 bps at 100% occupancy (NEW-01).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` |
| 4 | Capacity priced | Fully functional | 10% contractor share = 500 bu/day in `bookedUnitsByOwner` (8.33%, smallest); the slot row labelled `npc-willow` instead shows the aggregate 5,000 bu (NEW-01) |
| 5 | Elevator contention | Partially functional | `competitorQueueBuForDay` returns 5,000 bu/day; slot owner attribution is wrong and occupancy is saturated (NEW-01); farm reservations outside the 7-day window are dropped (NEW-02) |
| 6 | Redaction | Fully functional | public rows |
| 7 | Reachability | Fully functional | `get_competitors` |
| 8 | Scoring effect | Fully functional | relative NAV ranking (`runner/competitors.ts:276-310`); arena-live only; the capacity adjustment is a constant -20 bps at 100% occupancy (NEW-01) |
| 9 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CP-N1 (absolute NPC NAV disclosed) applies. The small apiary is still a real arena participant, so "small but real" pressure holds. [Re-verified: `publicCompetitorRows` returns `navCents`/`cashCents` (`src/farmbench/engine/competitor-arena.ts:181-185`); the note stands. The "small" part is only true in the summary: the slot row labelled `npc-willow` carries the full 5,000 bu aggregate (NEW-01).]

## New findings (enhancement pass)

### NEW-01 (Medium) - Shared elevator slot attributes the aggregate NPC booking to one cycled owner and is saturated every day

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (110-150); `src/farmbench/engine/state/advanced-systems-state.ts#SharedElevatorSlotState` (170-186); `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` (987-1003).
- Why: each slot's `bookedUnits` is `min(5_000, sum of every NPC's booked units)` and the four catalog shares total 120% (35+20+55+10), so every slot reports 5,000/5,000. Yet `ownerId` is assigned by rotation (`ownerBookedUnits[index % 4]`, line 135-136), so the slot labelled `npc-willow` claims 5,000 booked units even though Willow Creek Apiary's declared share is 500 bu (10%); the stable-owner contract says `ownerId` is the owner of the booking (`advanced-systems-state.ts:184-185`) and the farm mirror never sets `ownerId: 'farm'` (`logistics.ts:306-327`). Consequences: `competitorQueueBuForDay` is 5,000 every day; the NAV adjustment is always at its 20 bps cap; `get_elevator_slots` reports `availableUnits` 0 and the "fully booked" alert fires for all seven slots every day (`observe-alerts.ts:2872-2886`). Per-entity differentiation survives only in `competitorArenaSummary.bookedUnitsByOwner` (`competitor-arena.ts:212-228`), where willow is the smallest at 8.33%.
- Fix: either make each slot row per-owner (so `bookedUnits` matches `ownerId`) or drop `ownerId` when `bookedUnits` is the aggregate, and set `ownerId: 'farm'` when `farmBookedUnits > 0`. If a shared cap is intended, scale declared shares to the daily cap and keep the per-owner rows so the summary and slots agree. Fix once in `elevatorSlots` for all four NPC reports (shared root cause with npc-hansen/npc-orchard/npc-prairie).
- Positive regression: the per-owner slot rows sum to the aggregate booked units and each owner's row equals its `bookedUnitsByOwner` value; occupancy falls below 1 when the catalog shares total less than 100%.
- Negative regression: removing one competitor leaves the remaining owner attribution correct; farm reservations still appear in the same window.

### NEW-02 (Low) - Farm elevator reservation is silently dropped for delivery days outside the rolling 7-day window

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` (299-327), called at 772 and 1355; `src/farmbench/engine/competitor-arena.ts#elevatorSlots` window (125-132).
- Why: the mirror looks up `SLOT-<year>-<day>` only in the current seven-day window, while `haul_load`/`schedule_delivery` accept any day 1-365 (`logistics.ts:1290-1309`). A booking more than six days ahead finds no slot, so `farmBookedUnits` is never written and is not recovered when the day later enters the window - contradicting the function's own contract ("never silently dropped", 299-305) and under-reporting farm reservations in `get_elevator_slots` (`foundation.ts:965-984`) and the observation slice (`observe-views.ts:1430-1441`).
- Fix: persist pending farm reservations in a side map keyed by year/day (or re-derive `farmBookedUnits` from `state.scheduled` inside `elevatorSlots` rather than copying the prior array), so a reservation appears as soon as its day enters the window.
- Positive regression: a delivery booked for day+20 appears in the slot report when day+20 enters the window.
- Negative regression: in-window bookings still mirror exactly once and are not double counted.

## Enhancement pass summary

- Counts: 7 confirmed / 2 corrected / 0 invalidated / 2 new.
- Confirmed: stage claims 1, 2, 3, 6, 7, 8 (catalog row, opening economics, tick, redaction, reachability, relative-NAV scoring effect) and note CP-N1.
- Corrected: stage 4 (per-entity booked units only in the summary, not the slot rows) and stage 5 (contention is real but attribution/saturation is defective).
- Not established: stage 9 (economic result) - runtime not re-probed.
- No `findings-and-fixes.md` exists in this report directory and the enhancement brief forbids creating files, so the new findings are recorded here; method and evidence classes are in [verification.md](verification.md).
