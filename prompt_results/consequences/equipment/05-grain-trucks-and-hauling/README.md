# Consequence audit - grain trucks and hauling

Source-first audit of delayed, overloaded, contaminated, broken and unsafe grain
hauling: the load is followed from field/bin through truck limits, travel, elevator
receipt, quality gates, buyer refusal, ledger and NAV.

## Scope

- `grain_truck_25t` - opening truck + trailer, `machineId` = `equipmentId` =
  `grain_truck_25t`, `haul`/`unload_grain`/`transport_machine`, 25 short tons,
  0.35 L/km, 300 L tank, 80 kph, condition 60 / 6,500 h, resale anchor 2,200,000c
  (source-verified `src/farmbench/catalog/data/equipment.json`;
  `src/farmbench/engine/scenario.ts#buildStartingState`).
- `grain_truck_second` - same capabilities/payload/fuel, 7-day lead, 4,500,000c new /
  2,362,500c used. Not opening: a purchased unit receives a generated `M-<n>`
  `machineId` from `src/farmbench/core/ids.ts#nextMachineId` while keeping
  `equipmentId: grain_truck_second` (source-verified
  `src/farmbench/tools/registry/machinery.ts#buy_machine`).
- Coupling paths only: combine grain tank (`unload_grain`), grain bins, elevator
  receiving, road/field entrance infrastructure, CDL/crew, contractor pool.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified by the contract, not executed) |
| Ruleset | `standard`; resolves `rulesetId: 'realism_v1'` (source-verified `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` (`buildStartingState`) |
| Observability / detail | `full`; livestock detail declared `herd`, resolves `individual` (`run-config.ts`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for receivables/carryover rows; zoned harvest rows use `realism_v1` |

## Evidence classes

- **source-verified**: current `src/farmbench/**` and the non-test `lat.md/` docs, read
  directly in this pass.
- **committed-artifact**: catalog JSON and the previous audit files in this folder,
  treated as historical leads only.
- **runtime-probed**: none. No probe was authorized; runtime was not re-probed.
- **historical**: the prior audit report in this folder (all gates "PASS") - it is
  not current truth and several of its verdicts are corrected here from source.

## Overall verdict

**Partially functional** (technical) / **Partially functional** (economic).

- Technical support: the haul chain is real and persisted - load gate
  (payload/GVW/spring axle), same-day booking requirement, per-buyer receiving caps,
  deterministic `L-<order.id>-ELEV` receipt with a no-repost guard, truck
  double-booking refusal, breakdown/grounding pauses, Night fire with once-keyed
  loss, CDL/qualification gates, buyer standing and settlement. But three claimed
  consequence seams have no live trigger (machine/haul spills, trailer-bed
  carryover), the road-haul fuel/odometer basis is field geometry rather than road
  distance, and two settlement paths disagree on freight and booking consumption.
- Economic result: hauling is a cost centre with real freight, handling, fuel, wear,
  repair and resale. The measured costs are not quantity/distance-consistent, and
  one public path delivers grain without the freight charge.

## Highest-severity findings (details in findings-and-fixes.md)

1. **High** - haul work orders are planned from field geometry, so truck fuel,
   odometer, duration and wear scale with the source field's acres/shape, not the
   haul route or bushels (`planOperationCapacity` -> `planForZoneRequest` ->
   `planOperation`; `roadHaulBurnL`/`chargedRoadKm`).
2. **High** - the machine/haul spill seam has no trigger: `recordMachineSpill` and
   the haul spill helpers have no caller, so `settleMachineSpills` and the reporting
   violation can never fire.
3. **Medium** - payload/GVW/axle convert every crop at 56 lb/bu, ignoring the lot's
   persisted `testWeight` and `BUSHEL_WEIGHT_POUNDS` (prior F-05-01, still open).
4. **Medium** - trailer-bed carryover cannot occur (no bed writer) and its refusal
   notice names unregistered `clean_trailer_bed` (phantom enabling tool).
5. **Medium** - `sell_spot` `scheduleHaul` path books and activates a haul without
   the freight charge `haul_load` posts.
6. **Medium** - haul completion removes a delivery booking matching dest+quantity
   after the booking was already consumed, so it can cancel an unrelated booking.
7. **Medium** - truck tyre calibration has no consequence on road-haul fuel
   (`roadHaulBurnL` bypasses the calibration/fuel-quality uplift) and
   `stampMachineFuelQuality` has no caller.
8. **Medium** - `donate` consumes pledged grain without the lien sale guard that
   spot/elevator/direct enforce.

## Coverage caveats

- The second truck is acquisition-gated (7 days, 4.5M cents); it was audited through
  the same seams as the opening truck, not run.
- No tests, lint, typecheck, `lat check`, full checks or providers were run; no
  simulation probe was authorized. Every runtime statement below is labelled
  source-verified or unverified.
- Prior reports in this folder are historical; see findings-and-fixes.md
  "Resolved since prior audit".
