# Stage 5 — Downtime

The agent needs rock-ingestion downtime to consume field-work days and block subsequent work orders, so that protecting the combine has an opportunity cost beyond the repair bill. It does not. `rockOutcome.downtimeDays` is written once into a lot's `harvestReport` and read by no production code; the scheduler, work-order activation, and machinery-grounding paths never consult it. Downtime is a notice-only value, which is a central break in this persona's logic.

## What works

- The value is computed correctly: `rockIngestionOutcome` returns `downtimeDays = 2` for untrapped rock (`src/farmbench/engine/harvest.ts#rockIngestionOutcome:264-288`).
- It is persisted, not discarded: `crop-completion.ts:1129-1131` conditionally adds `rockIngestionDowntimeDays: rockOutcome.downtimeDays` to `baseLot.harvestReport`, and `harvestToInventory` stores `harvestReport` on the lot (`harvest.ts#harvestToInventory:374-376`). The field is typed on `HarvestReport` (`harvest.ts:38`). [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **No reader anywhere.** Across `src/` and `tests/`, `rockIngestionDowntimeDays` appears exactly twice: the type declaration (`harvest.ts:38`) and the write (`crop-completion.ts:1130`). No scheduler, work-order, machinery, or observation code consumes it. The two days exist only as inert lot data. (F-03)
- **No work day is lost.** Real work-order blocking is driven by `machineGrounded` (`machinery.ts:233`), `machineDelivered`, and `outOfService` in activation (`tools/registry-work-order-activation.ts:118`, `scheduler/capacity.ts:66`, `scheduler/index.ts:876`) and in the scripted driver (`runner/scripted.ts:229,268,288`). The rock path never sets any of these, so a "grounded for 2 days" event cannot block `plant_field`, `spray_field`, or a next harvest.
- **No calendar/phase effect.** The 4-phase/365-day clock (`clock.ts#PHASE_WINDOWS`; [[lat.md/simulation#Phase clock]]) advances through `runTick` (`tick.ts#runTick`); no `TickSystem` advances a rock-downtime counter, so days are not consumed even passively.
- **The luck of the roll, not the trap, decides.** The report field is populated whenever `rockOutcome.downtimeDays > 0` (i.e. untrapped rock present), even when the separate `stones.damage` cash roll fails (`crop-completion.ts:1218-1232`), so the agent can be told "2 days downtime" while losing no capacity at all — an advisory that contradicts reality.

## How to fix

- Give the harvest machine a bounded grounded-until date when untrapped rock is ingested (`machine.rockTrap.lastDamageYearIndex/lastDamageDay` already exist in state; `invariants-foundation.ts:352-359`), and have `machineGrounded` (`machinery.ts:233`) honour it so `maybeActivateCropWorkOrder` and `scheduler/capacity.ts` actually block work. Set `downtimeDays` from `repairDowntimeDays` (`machinery.ts:386`) rather than a constant.
- Emit a `rockIngestion` notice/alert with `enablingTool: 'configure_machine'` and a `downtimeDays` readout in `buildObservation` (`observe.ts:936-973`) so an agent sees the blocked capacity, not just a buried lot field.
- Add a seeded integration test: two identical fields, one harvested into untrapped rock, then a follow-up `plant_field`; assert the damaged arm's work order stays `QUEUED`/blocked for 2 days and its cash differs by the repair bill.

## Evidence

Source-verified: `harvest.ts:38,264-289,374-376`; `crop-completion.ts:1129-1131,1218-1232`; `machinery.ts#machineGrounded:233`; `tools/registry-work-order-activation.ts:118`; `engine/scheduler/capacity.ts:66`; `engine/scheduler/index.ts:876`; `runner/scripted.ts:229,268,288`; `clock.ts#PHASE_WINDOWS`; `tick.ts#runTick`. Zero readers of `rockIngestionDowntimeDays` across `src/`. Runtime seeded probe unavailable, see folder README. [[lat.md/machinery-labor#Machinery wear]]
