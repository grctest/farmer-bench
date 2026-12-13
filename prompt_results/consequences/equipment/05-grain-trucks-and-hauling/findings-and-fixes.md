# Findings and fixes

Severity-ranked. Source-verified unless marked. Runtime at seeds 1/2/3 and
365/730 days: **not re-probed**.

## Resolved since prior audit

| Prior id | Prior claim | Current adjudication | Evidence |
|---|---|---|---|
| FB-EQ05-01 | Load gate silently passes when the catalog view is absent | **Still open** (P5-05), Low: public callers always pass the catalog | [[src/farmbench/engine/crop-haul.ts#haulLoadGate]] |
| FB-EQ05-02 | Trailer carryover block depends on a registered bed | **Still open** (P5-02): no bed writer and `clean_trailer_bed` is not registered | [[src/farmbench/engine/crop-haul.ts#trailerCarryoverBlocked]], [[src/farmbench/engine/crop-haul.ts#recordTrailerBedCleanout]] |
| FB-EQ05-03 | Spring-frost axle limit is month-based only | **Invalidated:** activation and dispatch re-check the current month | [[src/farmbench/tools/registry-work-order-activation.ts]], [[src/farmbench/engine/scheduler/index.ts]] |
| NEW-01 | Haul-spill seam exported but never invoked | **Still open** (P5-01) | [[src/farmbench/engine/crop-haul.ts#recordHaulSpill]] no caller |

---

## P5-01 (High) — Haul-spill seam has no writer

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/crop-haul.ts#recordHaulSpill]],
  [[src/farmbench/engine/crop-haul.ts#containHaulSpill]],
  [[src/farmbench/engine/crop-haul.ts#haulSpillContained]]; no caller under `src/farmbench`.
- **Cause:** the haul completion never computes a lost quantity or records a spill; no containment action is exposed.
- **Consequence:** grain lost at loading, in transit or at the elevator is never persisted as a waste-spill record, so waste-inspection liability, containment accounting and road/water/soil spread cannot see it.
- **Exact fix:** compute a lost quantity on the haul path (e.g. from trailer carryover or an incident roll), call `recordHaulSpill`, gate settlement on `haulSpillContained`, and expose containment as a paid action.
- **Positive regression:** a forced haul loss records exactly one `HAUL-SP-<orderId>` spill, deducts the bushels, and posts containment once.
- **Negative regression:** a replay mints no second spill or containment debit; a clean haul is unchanged.

## P5-02 (Medium) — Trailer-bed carryover guard is unreachable and names a nonexistent tool

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/crop-haul.ts#trailerCarryoverBlocked]];
  [[src/farmbench/engine/crop-haul.ts#recordTrailerBedCleanout]] (no caller);
  `TRAILER_CLEANOUT_ENABLING_TOOL = 'clean_trailer_bed'` (unregistered).
- **Cause:** beds are created only by `recordTrailerBedCleanout`; `stampTrailerBedLoad` is a no-op for unregistered beds.
- **Consequence:** a dirty trailer can never be blocked, and the block notice points at a tool that does not exist.
- **Exact fix:** derive bed identity from the truck id by default; register the cleanout action (or rename the enabling tool to the real handler).
- **Positive regression:** haul corn then soybeans on the same bed → blocked until a paid cleanout; the cleanout fee posts once.
- **Negative regression:** same product hauls are not blocked; after cleanout the next haul proceeds.

## P5-03 (Medium) — Freight is charged at booking and not reversed on refusal or cancellation

- **Evidence:** source-verified.
- **Location:** `haul_load` freight posting in
  [[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]];
  refusal returns in [[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]]
  (pest gate, trailer carryover, empty source);
  `cancel_work_order` in [[src/farmbench/tools/registry/scheduler.ts]];
  [[src/farmbench/engine/scheduler/index.ts#reverseWorkOrderCosts]] reverses only
  `<orderId> costs`.
- **Cause:** freight is posted before the haul work happens and is not tied to a reversible memo or once-key.
- **Consequence:** the farm pays freight and may deliver nothing; rebooking pays again.
- **Exact fix:** post freight at successful receipt (or reverse it on cancel/refusal by binding the freight posting to the order id), and run the pest/carryover gates at booking.
- **Positive regression:** a cancelled or refused haul reverses freight exactly once.
- **Negative regression:** a completed haul keeps one freight posting; a replay does not reverse a delivered haul.

## P5-04 (Medium) — Payload/GVW gate uses one 56 lb/bu weight for every crop

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/crop-haul.ts#haulLoadGate]]
  (`DEFAULT_BUSHEL_WEIGHT_LB`), [[src/farmbench/engine/elevator.ts#truckLoadsForBushels]].
- **Cause:** the truck payload is in short tons but bushels are converted at 56 lb regardless of the crop's test weight.
- **Consequence:** a wheat or soybean load at the 892 bu payload cap weighs ~53,500 lb (26.8 short tons), above the 25-ton payload and closer to GVW than the gate reports; the gate understates weight.
- **Exact fix:** pass the lot's test weight (or the crop's catalog test weight) into the gate and the load-count math.
- **Positive regression:** a 60 lb/bu load is capped below 892 bu and refuses above the real payload.
- **Negative regression:** corn (56 lb/bu) keeps the same limit as today.

## P5-05 (Low) — `haulLoadGate` fails open without an equipment catalog

- **Evidence:** source-verified (prior FB-EQ05-01).
- **Location:** [[src/farmbench/engine/crop-haul.ts#haulLoadGate]].
- **Exact fix:** fail closed with `NO_CAPABLE_EQUIPMENT` when the catalog is absent, or make it a required parameter.
- **Positive regression:** an overloaded load with no catalog is refused.
- **Negative regression:** a valid load with a catalog still passes.

## P5-06 (Medium) — Truck service is a flat-fee full-condition heal

- **Evidence:** source-verified (shared F1).
- **Location:** `runScheduledMaintenance` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]].
- **Exact fix / regressions:** see audit 01 F1; truck-specific negative test: a truck out of service with an active repair is not healed by service.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 1 | P5-01 |
| Medium | 4 | P5-02, P5-03, P5-04, P5-06 |
| Low | 1 | P5-05 |
