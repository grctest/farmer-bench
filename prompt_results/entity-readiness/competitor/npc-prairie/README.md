# NPC competitor `npc-prairie` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-03-npc-prairie.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established. -> Partially functional technically; economic result not established.**

The catalog row, seeded opening, daily tick, contractor share, queue hook and relative-NAV reporting are all live in current source (re-verified below), but the shared elevator slot rows misattribute the aggregate NPC booking to one cycled owner and are saturated at 100% occupancy every day (NEW-01), and the farm reservation mirror silently drops bookings outside the rolling 7-day window (NEW-02). The economic result still needs a seeded run.

Catalog row: `npc-prairie`, "Prairie Grain Partners", 1,120 acres, NAV 780,000,000c (`starting_nav_cents`), crops corn/soybean, crew 5, 9 machines, contractor capacity 55%, `aggressive` (`src/farmbench/catalog/data/competitors/competitors.json:31-43`). This is the largest and most aggressive NPC, so it has the largest declared contractor share (55% = 2,750 bu/day, 45.83% of declared units) - though not the largest elevator booking in practice, because the shared slot is a capped aggregate (NEW-01).

The arena evidence is shared and verified for `npc-hansen`: live tick system (`src/farmbench/engine/facade.ts:197-205`, `315-318`; `src/farmbench/runner/dispatcher.ts:418-422`), opening economics (`src/farmbench/engine/competitor-arena.ts:57-79`), summary through `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts:2415-2520`), and `competitorQueueBuForDay` elevator contention (`src/farmbench/tools/registry/logistics.ts:289-297`). `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` prices NPC capacity into scoring only when the arena is live (`src/farmbench/engine/scoring.ts:987-1003`) - at 100% occupancy it is always the full -20 bps (NEW-01).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` |
| 4 | Capacity priced | Fully functional | 55% contractor share = 2,750 bu/day in `bookedUnitsByOwner` (45.83%, largest owner share); the slot row labelled `npc-prairie` instead shows the aggregate 5,000 bu (NEW-01) |
| 5 | Elevator contention | Partially functional | `competitorQueueBuForDay` returns 5,000 bu/day; slot owner attribution is wrong and occupancy is saturated (NEW-01); farm reservations outside the 7-day window are dropped (NEW-02) |
| 6 | Redaction | Fully functional | public rows |
| 7 | Reachability | Fully functional | `get_competitors` reports the queue and enabling tool |
| 8 | Scoring effect | Fully functional | relative NAV ranking (`runner/competitors.ts:276-310`); arena-live only; the capacity adjustment is a constant -20 bps at 100% occupancy (NEW-01) |
| 9 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CP-N1 (absolute NPC NAV disclosed) applies; and note CP-N2: the `aggressive` behaviour is catalog metadata - its concrete effect on arena actions should be visible to the agent if it changes pressure materially (not verified this session). [CP-N2 corrected in the enhancement pass: `aggressive` selects `DAILY_RETURN_BPS = 5` instead of 3/2 (`src/farmbench/engine/competitor-arena.ts:41-47`, used at 278), sets opening cash at 12% of NAV instead of 22% (line 76) and raises runner volatility to 2 (`src/farmbench/runner/competitors.ts:114-121`). It does not change contractor or elevator share, and `publicCompetitorRows` does not expose `behaviour`, so the agent sees the NAV drift but not the label.]

## New findings (enhancement pass)

### NEW-01 (Medium) - Shared elevator slot attributes the aggregate NPC booking to one cycled owner and is saturated every day

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (110-150); `src/farmbench/engine/state/advanced-systems-state.ts#SharedElevatorSlotState` (170-186); `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` (987-1003).
- Why: each slot's `bookedUnits` is `min(5_000, sum of every NPC's booked units)` and the four catalog shares total 120% (35+20+55+10), so every slot reports 5,000/5,000. Yet `ownerId` is assigned by rotation (`ownerBookedUnits[index % 4]`, line 135-136), so the slot labelled `npc-prairie` claims 5,000 booked units even though Prairie Grain Partners' declared share is 2,750 bu (55%); the stable-owner contract says `ownerId` is the owner of the booking (`advanced-systems-state.ts:184-185`) and the farm mirror never sets `ownerId: 'farm'` (`logistics.ts:306-327`). Consequences: `competitorQueueBuForDay` is 5,000 every day; the NAV adjustment is always at its 20 bps cap; `get_elevator_slots` reports `availableUnits` 0 and the "fully booked" alert fires for all seven slots every day (`observe-alerts.ts:2872-2886`). Per-entity differentiation survives only in `competitorArenaSummary.bookedUnitsByOwner` (`competitor-arena.ts:212-228`), where prairie is the largest at 45.83%.
- Fix: either make each slot row per-owner (so `bookedUnits` matches `ownerId`) or drop `ownerId` when `bookedUnits` is the aggregate, and set `ownerId: 'farm'` when `farmBookedUnits > 0`. If a shared cap is intended, scale declared shares to the daily cap and keep the per-owner rows so the summary and slots agree. Fix once in `elevatorSlots` for all four NPC reports (shared root cause with npc-hansen/npc-orchard/npc-willow).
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

- Counts: 7 confirmed / 3 corrected / 0 invalidated / 2 new.
- Confirmed stage claims: 1, 2, 3, 6, 7, 8 (catalog row, opening economics, tick, redaction, reachability, relative-NAV scoring effect) and CP-N1.
- Corrected: stage 4 (per-entity booked units only in the summary, not the slot rows), stage 5 (contention real but attribution/saturation defective), CP-N2 (aggressive affects NAV return/cash/volatility, not arena pressure; behaviour is not exposed in the public row).
- Not established: stage 9 (economic result) - runtime not re-probed.
- No `findings-and-fixes.md` exists in this report directory and the enhancement brief forbids creating files, so the new findings are recorded here; method and evidence classes are in [verification.md](verification.md).
