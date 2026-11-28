# 07 — Overload probe

## Question
With more orders than slots, does the scheduler queue rather than over-bind?

## Documented intent
`lat.md/scheduler.md:79`: crop-work tools bind a runnable machine/operator or queue; `#Scheduling loop` covers `selectNextQueuedOrder`/`preemptForHigherPriority`.

## Source-verified trace
`src/farmbench/engine/scheduler/index.ts` binds `usedMachineIds`/`usedOperatorIds` (`:1349-1355`), compares `boundTruckSlots` to `truckSlots` (`:1357-1358`, `:1414-1416`), and adds a truck binding at `:1463`; `get_action_capacity` reports `boundMachines`/`schedulableMachines` and `queued` (`registry/scheduler.ts:268-284`). Activation honors the reserve budget (`registry-work-order-activation.ts:988-992`).

## Runtime probe
Not probed with an over-order batch this run; conclusion is source-verified only.

## Verdict
**WORKS (source-verified, not probed).** Binding gates exist on machine, operator and truck resources.

## Fix
Add a `--seed 1` overload probe that submits more orders than slots and asserts `queued` grows while bound counts stay at the caps. Currently the agent cannot see bound/schedulable truck slots (Medium finding in `findings-and-fixes.md`).

**Evidence:** source-verified (`scheduler/index.ts:1349-1463`, `registry/scheduler.ts:268-284`).
