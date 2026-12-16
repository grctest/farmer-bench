# Stage 2 - Tillage and residue choices

## What works (source-verified)

- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` publishes per-system
  fuel, erosion, residue-retention and compaction multipliers;
  `#tillagePolicyFor` reads the optional `tillageSystem` from the field and
  defaults to conventional; `#TILLAGE_FORBIDDEN_OPERATIONS` and
  `#tillageConflictReason` refuse a forbidden pass (for example a `till` order
  on a no-till field).
- Residue is settled by `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`
  each tick and feeds `coverFractionForField` and the erosion protection term.
- The `set_tillage_system` tool (`src/farmbench/tools/registry/...` via
  `crop-plan` tooling, `lat.md/crops.md#Tillage strategy and field plans`)
  records the choice; `till` work orders settle residue retention in
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- `erosionMultiplier` from the policy scales the annual erosion rate in the
  agronomy pass, so the choice reaches settlement.

## Gaps for an agent

- The residue that protects soil is engine-settled; the agent's control is the
  tillage system and the passes it books. The field readout shows
  `residueKgHa` but not the resulting cover fraction or erosion multiplier, so
  the agent cannot see the consequence before choosing a pass (Low).
- Cover crops contribute through their stand/termination path rather than a
  distinct erosion term; the protection is indirect.

## Verdict

**Reachable and functional**: the conservation choice is a real, catalogued
input to erosion.
