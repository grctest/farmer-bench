# Findings and fixes - 22 stone-bruise / rock-ingestion

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## High

### H1 - Rock-trap mitigation is unreachable
- Evidence: `src/farmbench/engine/state/foundation-seams.ts#RockTrapState` (line 519) is read at `src/farmbench/engine/crop-completion-harvest.ts:858-865` via `harvestMachine?.rockTrap?.engaged` and via the `rockTrapEngaged` parameter threaded from `src/farmbench/engine/crop-completion.ts:1688,1786`. No tool, engine handler or scenario writer sets `engaged`; the three live callers (`src/farmbench/engine/scheduler/index.ts:2614`, `src/farmbench/engine/coop-system.ts:842`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:973`) pass no `rockTrapEngaged`. `invariants-foundation.ts:373-380` only validates the shape.
- Impact: a documented mitigation ("an engaged trap shrugs rock", `harvest.ts:512-516`) can never be bought or used. The agent's only real mitigation is stone picking.
- Fix: add an `engage_rock_trap` tool (or a `configure_machine` option) that writes `machine.rockTrap.engaged`, expose it in machine status, and pass `harvestMachine.rockTrap.engaged` to settlement (already read). If intentionally unimplemented, delete the `rockTrapEngaged` parameter and effect field (`scheduler/work-orders.ts:233`) so the surface stops promising it.

## Medium

### M1 - Combined stone loss is double-counted but not disclosed
- Evidence: quantity is multiplied by `(1 - stoneDockage)` at `crop-completion-harvest.ts:1315`; value is multiplied by `stoneQualityFactor` inside `soilGradingQualityFactor` at `crop-completion-harvest.ts:1251-1253` and `soil-grading.ts:555`. `stoneBruiseRiskPct` (`soil-grading.ts:383-394`) publishes only the value-side share.
- Impact: potato at load 3 loses 18% quantity + 18% value (~32.8% gross) while the published risk says 18%. Pick decisions are biased against picking.
- Fix: either apply the dock once, or publish `1 - (1 - stoneDockage) * stoneQualityFactor(load, cropId)` in `observe-views.ts` and document both legs.

### M2 - Rock damage is billed without a bound machine
- Evidence: contractor harvest synthesizes `machineId: 'CONTRACTOR'` (`tools/registry/machinery/hire-contractor.ts:960`); `applyHarvestDowntime` matches no machine (`harvest.ts:552-570`) while `crop-completion-harvest.ts:323-343` still posts 25,000 to `repairs`.
- Impact: the farm pays cash but no downtime is charged to anyone; the penalty is inconsistent between owned and hired harvest.
- Fix: skip the ingestion bill when no owned machine is bound, or charge a contractor availability/standing penalty through `bookContractor`.

### M3 - Downtime state is not observable
- Evidence: `applyHarvestDowntime` writes `outOfService`, `readyTick`, `partsStatus: 'ordered'`, `workshopJobId: 'ROCK-...'` (`harvest.ts:538-570`); `machineCapabilityVerdict` blocks on it (`machine-capability.ts:122`); `completeReadyRepairs` clears it (`machinery-system.ts:1071-1097`). Neither observation nor the shop status projects the `ROCK-` job.
- Impact: the agent learns about the block only from a refused order.
- Fix: publish `outOfService`, `readyTick` and `workshopJobId` in machine status, and register the rock job in `manage_shop`.

## Low

### L1 - Two independent rock bills can stack
- Evidence: `crop-completion-harvest.ts:268-322` (8,500 x load + condition loss) and `:323-343` (25,000) are separate blocks.
- Impact: worst case on a load-3 root field is 25,000 + 25,500 plus condition loss - larger than either published constant implies.
- Fix: document the intended worst case or make the bills exclusive.

### L2 - Stone load is a field scalar with no zone read
- Evidence: `scenario.ts:713` seeds one load per field; zoned runs (`run-config.ts#SPATIAL_DEFAULTS`) have no per-zone stone surface.
- Impact: a zoned root field gets one dock for all zones; the agent cannot target a pick at the stony zone.
- Fix: either document the field-level simplification or add a zone-weighted stone load.

### L3 - Harvest explain omits the quantity dock
- Evidence: `observe-views.ts#harvestExplainView` (`observe-views.ts:2578-2617`) recomputes `soilGradingQualityFactor` only.
- Impact: explain and settlement disagree on total stone loss.
- Fix: add the quantity-side dock to the explain block from the same helper.
