# Stage 3 — Wear

**Status: WORKS.** Condition decays on real work and capacity responds before grounding.
*Evidence: source-verified.*

`src/farmbench/engine/machinery.ts#applyMachineWear` (232) updates condition; live
caller `machinery-system.ts#createMachinerySystem` calls it at 400 in the breakdown/
wear branch. `capacityResourcesForState` filters `machine.condition > 0` and
`!machineGrounded(machine)` (`capacity.ts:214-216`), so decayed/grounded units drop out of
the slot count immediately. `lat.md/machinery-labor.md#Machinery wear` names the same
symbols. (committed-artifact + source-verified.)

No defect: wear feeds the capacity resource count on the live path.
