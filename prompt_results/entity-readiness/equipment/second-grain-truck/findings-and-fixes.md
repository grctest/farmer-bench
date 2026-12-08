# Findings and fixes - second grain truck

Severity ladder: Critical, High, Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Three Medium and two Low findings follow.

Enhancement pass (2026-12-08): every finding re-derived from current source. Counts: 4 confirmed, 1 corrected, 0 invalidated, 2 new. S2-F05 is re-graded Low -> High for the missing cold-exposure cap (same defect graded High in the 150/300 hp tractor reports). Runtime not re-probed (no seed drawn; canonical opening `buildStartingState`, realism_v1, 365 days if it is ever run).

---

## S2-F01 - Parallelisation is bounded by shared crew, elevator queue and dryer

- **Severity**: Medium
- **Location**: `src/farmbench/engine/scheduler/capacity.ts:370-381` (`crew = 1 + employed`, `trucks = serviceableTrucks`); `src/farmbench/engine/scheduler/index.ts:518` (`boundTruckSlots`); `src/farmbench/engine/elevator.ts:173`; `src/farmbench/engine/drying.ts`.
- **What the prompt claims**: a second truck parallelises harvest hauling and earns its keep.
- **What current source does**: a second serviceable truck raises the `trucks` slot count, so two haul orders can be bound. But crew hours are unchanged by a truck, the elevator queue and the dryer are shared, and idle cost is charged against the buyer's net bid. A single-owner crew can serialise the two trucks.
- **Why it matters**: the extra capital may not earn its keep; the prompt explicitly says the claim is economic and must be tested against shared bottlenecks rather than assumed.
- **Exact fix**: no source change is necessarily needed - this is an economic outcome. Optionally publish a `driverCapacity` readout in `get_machinery_status` so the agent can see the crew-vs-truck-slot bound.
- **Positive regression scenario**: with a hired driver and a wet-corn bottleneck, the two-truck run delivers more bushels before harvest closes than the one-truck run.
- **Negative regression scenario**: with one owner and a full dryer, the second truck delivers no extra bushels.

Re-verified: `crew: 1 + employed` (`capacity.ts:372`), `trucks: serviceableTrucks` (`:381`), `boundTruckSlots` (`scheduler/index.ts:518`, consumed at `:1166,1552`), live queue pricing `elevatorQueueCost` (`elevator.ts:173`). The fix is valid as written (economic, not source-changing).

---

## S2-F02 - Distance fuel charges one-way distance per load

- **Severity**: Medium
- **Location**: `src/farmbench/engine/machinery-system.ts:800-835`.
- **What the prompt claims**: distance fuel at 0.35 L/km (the prompt records dist-fuel as open).
- **What current source does**: `oneWay * 0.35 * loads * terrain`; the return leg is not charged. With two trucks every load's return trip is uncharged.
- **Why it matters**: fuel is under-stated by roughly half for dedicated hauls, which flatters the second truck's economics.
- **Exact fix**: charge the round trip in `roadHaulBurnL`.
- **Positive regression scenario**: a haul burns ~2x the one-way distance.
- **Negative regression scenario**: a one-way move is unchanged.

Re-verified: `roadHaulBurnL` (`machinery-system.ts:800-835`) prices `distanceKm × rate × loads × (1 + terrainUplift)`; `distanceKm` is the provisional **one-way** distance (`task-assignments.ts:282-296`, "Provisional one-way distances") or `chargedRoadKm(order)` (`:837-846`). The work-order distance itself is one-way (`scheduler/index.ts:294,385`). Source-verified.

**Improved fix:** charge the return leg only in `roadHaulBurnL` (e.g. `distanceKm × 2` for a completed haul), and leave `regulatoryHaulDistanceKm` (`registry-work-order-activation.ts:124-127`) one-way because the CDL exemption is a one-way radius. Regression: positive - a haul burns about twice the one-way litres while the CDL gate is unchanged; negative - a `transport_machine` move that is one-way by design is unchanged.

---

## S2-F03 - Payload/GVW/axle math uses a 56 lb/bu default

- **Severity**: Medium
- **Location**: `src/farmbench/engine/crop-haul.ts:405-416`.
- **What the prompt claims**: the truck respects 25 short tons, 80,000 lb GVW and the seasonal axle limit.
- **What current source does**: `loadLb = bushels * 56` for every crop.
- **Why it matters**: a heavier grain is under-weighed, so a compliance breach can pass both trucks.
- **Exact fix**: use the lot's crop test weight.
- **Positive regression scenario**: a wheat load over the axle limit is refused.
- **Negative regression scenario**: corn is unchanged at 56.

Re-verified: `haulLoadGate` still computes `payloadBu` from `DEFAULT_BUSHEL_WEIGHT_LB` (`crop-haul.ts:405-408`) and `loadLb = bushels * DEFAULT_BUSHEL_WEIGHT_LB` (`:416`) before the GVW (`:417-428`) and spring-axle (`:429-446`) checks. The exported test-weight authority `publishedTestWeightBandForCrop` exists (`crop-quality.ts:2612`) but the gate does not consume it (source-verified). The fix is valid; name the authority: `publishedTestWeightBandForCrop(lot.productId)`.

---

## S2-F04 - `elevatorQueueWaitMinutes` has no production caller

- **Severity**: Low
- **Location**: `src/farmbench/engine/storage-logistics.ts:745`.
- **What the prompt claims**: queue wait is a real time cost.
- **What current source does**: the live cost is `elevatorQueueCost` (`src/farmbench/engine/elevator.ts:173`); `elevatorQueueWaitMinutes` is unused.
- **Why it matters**: duplicate queue formulas can drift.
- **Exact fix**: delete it or route it to `elevatorQueueWaitHours`.
- **Positive regression scenario**: live queue wait unchanged.
- **Negative regression scenario**: no remaining reference.

Re-verified: `elevatorQueueWaitMinutes` is defined at `storage-logistics.ts:745-751` and has no caller in `src/`; the live helpers are `elevatorQueueCost` (`elevator.ts:173`) and `elevatorQueueWaitHours` (`elevator.ts:561`, used at `:609` and `markets-tool-sell-spot.ts:699`) (source-verified). The fix is valid as written.

---

## S2-F05 (Low -> High) - Cold wear multiplier 4 and no hard 6-exposure cap

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **What the prompt claims**: cold `wearFactor` 2 vs warm 0.5; up to 8%/night for at most 6 exposures.
- **What current source does**: cold multiplier is 4, and the exposure loss decays with no cap at 6.
- **Why it matters**: the prompt's magnitudes drift from source.
- **Exact fix**: update the prompt text, or change the constants if the prompt is the intent.
- **Positive regression scenario**: a freezing pass reports multiplier 4.
- **Negative regression scenario**: a warm pass reports 0.5.

Re-verified: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), consumed at `machinery-system.ts:449-451`; `applyMachineColdExposure` (`:2534-2611`) decays by `max(0.1, 1/(1+count×0.25))` (`:2574-2592`) with no annual limit (source-verified).

**Re-grade rationale (Low -> High):** the missing cap is the identical defect graded High as RC150-01 and RC300-01: up to 8%/night with harmonic decay can cost tens of condition points in one freeze season and ground the truck. The multiplier drift alone stays Low. The bundle takes the higher grade. Improved fix: cap on the persisted `coldExposureCount` at six per year, and pin `COLD_WEAR_MULTIPLIER` in a test or correct the prompt to 4.

---

## NEW-01 - New-truck NAV is stamped at purchase cost while the sale quote is 25% lower

- **Severity**: Medium
- **Evidence class**: source-verified.
- **Location**: `src/farmbench/tools/registry/machinery.ts:1163-1181`; `src/farmbench/engine/machinery.ts:565-580,1765,1773-1778`; `src/farmbench/engine/scoring.ts:574-577`.
- **Why**: a new 4,500,000¢ truck is booked into NAV at 4,500,000¢, but `machineSaleQuoteCents` returns ~3,375,000¢ (25% haircut plus hours/age). NAV overstates realisable value by ~1,125,000¢ until the first condition write. The design comment at `machinery.ts:556-564` says NAV and sale quote share one basis.
- **Fix**: stamp new units through `realisticResaleValueCents` (same one-basis fix as the tractor reports' RC150-03/RC300-03).
- **Positive regression**: NAV equals the private-sale quote on the purchase tick.
- **Negative regression**: purchase ledger and `purchaseCostCents` basis unchanged; used-unit mint unchanged.

---

## NEW-02 - Contractor hauling is not a genuine fallback: it records cost but moves no grain

- **Severity**: Medium
- **Evidence class**: source-verified.
- **Location**: `src/farmbench/tools/registry/machinery/hire-contractor.ts:60-64,786-829,1085-1097,1166-1174`.
- **Why**: stage 9 marks the contractor fallback "Wired" citing `equipment-acquisition.ts:115` (`contractorHireCents`, a pure acres × rate helper). For `hauling`/`trucking`, `hire_contractor` validates `lotId`/`bushels`, posts the contractor expense and a completed order, and echoes `hauledLotId`/`hauledBushels`/`dest`, but never calls `applyHaulWorkOrder`; the lot is unchanged. When both owned trucks are out of service the advertised fallback moves no bushels.
- **Fix**: settle contractor hauls through `applyHaulWorkOrder` (deterministic receipt id), or remove the echoed haul fields and return `NO_GRAIN_MOVED` with `enablingTool: 'haul_load'` so the fallback is not overstated.
- **Positive regression**: both trucks out of service + a hired haul moves the named bushels out of the lot and issues a receipt exactly once.
- **Negative regression**: contractor spraying still applies product and crop effect; a booked-only hire still locks crew-days without moving grain.

## Prior-audit items re-checked

- truck-tank, config-obs, odom-drift: **Resolved** for the shared truck code.
- dist-fuel and payload-weight: **Still open** (S2-F02, S2-F03).
- Parallelisation: **Economic, unproven** (S2-F01).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| S2-F01 | Confirmed - crew `1 + employed`, trucks from serviceable fleet |
| S2-F02 | Confirmed - one-way distance charged per load |
| S2-F03 | Confirmed - 56 lb/bu default; test-weight authority exists but is unused by the gate |
| S2-F04 | Confirmed - dead helper, no caller |
| S2-F05 | Corrected - Low -> High for the missing cold-exposure cap |
| NEW-01 | New - NAV at mint exceeds sale quote by 1,125,000¢ on a new truck |
| NEW-02 | New - contractor hauling records cost but moves no grain |

Counts: 4 confirmed / 1 corrected / 0 invalidated / 2 new. No runtime probe was performed.
