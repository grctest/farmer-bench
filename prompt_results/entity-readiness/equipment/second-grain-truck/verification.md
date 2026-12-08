# Verification - second grain truck

## Method

Source-only audit. I read the design docs, then re-derived each claim from the catalog row, registry entries, handlers, engine mutations, the machinery Night pass, the scheduler capacity/slot math, observations, ledger/NAV and invariants.

## Sources read

- `lat.md/machinery-labor.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/scoring.md`.
- `src/farmbench/catalog/data/equipment.json`.
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-haul.ts`, `elevator.ts`, `storage-logistics.ts`, `drying.ts`, `scoring.ts`, `scenario.ts`.
- `src/farmbench/engine/scheduler/capacity.ts`, `scheduler/index.ts`, `scheduler/machine-capability.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-auction.ts`, `logistics.ts`, `storage.ts`.

## Evidence classes used

- **source-verified**: most claims.
- **committed-artifact**: catalog numbers.
- **runtime-probed**: none.
- **historical**: prior-audit items only.

## Claims not verified

- That the second truck is economically worth its capital (parallelisation payoff).
- End-to-end dispatcher success.
- Harness-crash safety of every rejection.

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. Runtime behaviour is **not re-probed**. No seed was drawn, so the parallelisation comparison was not executed.

## Prior-audit items checked

- truck-tank, config-obs, odom-drift: resolved.
- dist-fuel: still open (S2-F02).
- payload-weight: still open (S2-F03).
- Parallelisation: recorded as S2-F01 (economic, unproven).

## Enhancement pass (2026-12-08)

Re-derived every finding from current source. No runtime probe (no `bun test`, harness, provider or lat CLI). The opening frame is unchanged (`buildStartingState`, realism_v1, 365 days); no seed was drawn, so nothing is claimed as a run.

Source-verified re-checks:

- S2-F01: `crew: 1 + employed` (`scheduler/capacity.ts:372`), `trucks: serviceableTrucks` (`:381`), `boundTruckSlots` (`scheduler/index.ts:518`). **Confirmed.**
- S2-F02: `roadHaulBurnL` charges one-way `distanceKm × 0.35 × loads` (`machinery-system.ts:800-835`); distances are documented one-way (`task-assignments.ts:282-296`). **Confirmed.**
- S2-F03: `haulLoadGate` uses `DEFAULT_BUSHEL_WEIGHT_LB` for capacity and `loadLb` (`crop-haul.ts:405-416`); `publishedTestWeightBandForCrop` (`crop-quality.ts:2612`) is not consumed there. **Confirmed.**
- S2-F04: `elevatorQueueWaitMinutes` (`storage-logistics.ts:745-751`) has no caller; live helpers are `elevatorQueueCost` (`elevator.ts:173`) and `elevatorQueueWaitHours` (`:561`). **Confirmed.**
- S2-F05: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`); no annual exposure cap (`machinery-system.ts:2574-2592`). **Corrected, Low -> High** for the cap component.

New findings added:

- NEW-01: new-unit NAV stamp `costCents` (`tools/registry/machinery.ts:1163-1181`) vs the sale quote through `realisticResaleValueCents` (`machinery.ts:565-580,1765,1773-1778`), scored at `scoring.ts:574-577`: 4,500,000¢ vs ~3,375,000¢.
- NEW-02: `hire_contractor` hauling/trucking is recorded-only (`hire-contractor.ts:60-64`); the immediate path validates and echoes the lot/bushels (`:786-829,1166-1174`) but posts only the expense (`:1085-1097`), never `applyHaulWorkOrder`. Stage 9's "contractor fallback Wired" citation (`equipment-acquisition.ts:115`, a pure helper) was corrected.

What could not be re-verified (runtime): the parallelisation payoff, end-to-end dispatcher success and harness-crash safety of every rejection. They keep their original evidence class ("runtime not re-probed").

Queries used: `read` of `equipment.json`, `crop-haul.ts`, `scheduler/capacity.ts`, `machinery-system.ts`, `storage-logistics.ts`, `task-assignments.ts`, `hire-contractor.ts`; `grep` for `grain_truck_second|grain_truck_25t`, `elevatorQueueWaitMinutes|elevatorQueueCost|elevatorQueueWaitHours`, `publishedTestWeightBandForCrop|testWeight`, `boundTruckSlots`, `haulDistanceKmForDest|chargedDistanceKm`, `truckDoubleBookingRefusal`.

Evidence-class summary of the pass: source-verified for all re-checked claims; committed-artifact for catalog literals; runtime-probed none; historical none. Counts: 4 confirmed, 1 corrected, 0 invalidated, 2 new.
