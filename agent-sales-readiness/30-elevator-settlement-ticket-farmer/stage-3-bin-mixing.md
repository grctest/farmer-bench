# Stage 3 — Bin mixing

The question is whether mixing lots of different quality changes the ticket grade or price, or is cosmetic. **Partly:** a moisture-spread dockage is computed from co-located lots and posted to cash, but the documented grade downgrade helper is dead code and the haul seam replaces the original bin identity with the elevator, so the provenance the mechanic claims to use is not the provenance it measures.

## What works

- `settle_elevator` scans other inventory lots sharing `lot.storageStructureId` and computes the maximum pairwise moisture spread (`src/farmbench/tools/registry/logistics.ts:774-795`), then calls `binMixingDockageCents` (`elevator.ts:293-310`) on the paid bushels (`:796-800`). [[lat.md/marketing-channels#Elevator and freight]]
- The dockage is real and bounded: zero at ≤2 spread points, at most 25% of gross for very wide spreads (`elevator.ts:307-309`), and it enters `extraDockageCents` → `adjustment` → a `cash` credit / `marketing` debit posting (`logistics.ts:855-856,870-893`), a ticket line (`:930`) and `data.binMixingDockageCents` (`:986`).
- `binMixingDockageCents` is genuinely live in production (callers: `logistics.ts:9,796`); this is not a dead helper.

## What is broken or missing for an AI agent

- **F-03 — `binGradeAfterMixing` is dead.** The grade-ladder downgrade (`elevator.ts:651-680`: >2 pts → one step down `BIN_GRADE_LADDER`, >5 pts → `sample`) has no production caller; its only imports are `tests/unit/engine/crop-protection-harvest-settlement.test.ts:24,268-271,405`. `settle_elevator` never calls it, so `effectiveGrade` (`logistics.ts:724`) and the price derived from it are unchanged by mixing. [[lat.md/marketing-channels#Elevator and freight]]
- **F-03 — provenance is replaced at haul.** `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:62-76`) creates a new lot with `storageStructureId: 'elevator'` (`ELEVATOR_RECEIVING_STRUCTURE_ID`, `invariants.ts:368`) and discards the farm bin's id. The spread at `logistics.ts:777-793` is therefore measured between lots that happen to share the elevator, not between the lots that were actually stored together in a wet/dry bin — the exact opposite of the documented "wet pocket rots the bin" rationale (`elevator.ts:288-292`).
- `data.moistureSpreadPts` (`logistics.ts:985`) reports the measured spread but there is no pre-haul mixing preview tool, so an agent cannot avoid a bad mix before paying for freight and handling.
- A downgraded `sample` grade from `binGradeAfterMixing` would have changed the price through `qualityAdjustedPriceCents` (`market-sale-paths.ts:22-68`); because the helper is dead, only the separate dockage percentage reaches cash.

## How to fix

1. Call `binGradeAfterMixing(lot.grade ?? 'US No. 1', moistureSpread)` in `settle_elevator` immediately after the spread is computed (`logistics.ts:795`) and feed the result into `effectiveGrade` (`:724`) before `settledLotPriceCents` (`:728`), retiring the double-counting dockage if the grade haircut is preferred.
2. In `applyHaulWorkOrder` (`crop-haul.ts:62-76`), retain `originStructureId: lot.storageStructureId` and use it (not the elevator id) for the mixing-provenance scan, while keeping `storageStructureId: 'elevator'` for settlement eligibility.
3. Add a `get_bin_mixing_risk` read tool that reports the spread and the would-be grade for a lot and its intended haul destination, with an `enablingTool` of `haul_load`.

## Evidence

Source-verified: `engine/elevator.ts:288-310,651-680`; `tools/registry/logistics.ts:774-800,855-856,870-893,930,985-986`; `engine/crop-haul.ts:62-76`; `engine/state/invariants.ts:368`; dead-caller trace `tests/unit/engine/crop-protection-harvest-settlement.test.ts:24,268-271,405`; `engine/market-sale-paths.ts:22-68`. No runtime probe exercised this path (see F-11).
