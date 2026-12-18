# Stage 2 - Tillage and residue choices

## What works (source-verified)

- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` (lines 19-56)
  publishes per-system fuel, erosion, residue-retention and compaction
  multipliers: conventional 1.0 erosion, reduced 0.7, strip till 0.5, no till
  0.25, ridge 0.6. `#tillagePolicyFor` (lines 64-68) reads the optional
  `tillageSystem` from the field and defaults to conventional.
- `#TILLAGE_FORBIDDEN_OPERATIONS` (lines 71-79) and `#tillageConflictReason`
  (lines 82-91) refuse a forbidden pass (for example a `till` order on a no-till
  field), and `#assertTillageSystem` is the throwing guard.
- Residue is settled by `#tillagePolicySettlement` (lines 140-164) each tick and
  feeds `coverFractionForField` and the erosion protection term.
- The `set_tillage_system` tool
  (`src/farmbench/tools/registry/field-work.ts`, lines 1690-1720) records the
  choice, validates against `isTillageSystem`, and persists it on the field.
  `till` work orders settle residue retention in
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  (lines ~1833-1900), scaling by the policy and machine condition.
- `erosionMultiplier` scales the annual erosion rate in the agronomy pass
  (`src/farmbench/engine/agronomy.ts`, line 1514), so the choice reaches
  settlement.

## Gaps for an agent

- The policy table is not exposed through any tool or observation: a grep for
  `erosionMultiplier` finds only the engine use in agronomy.ts:1514, and
  `get_field_status` shows `tillageSystem` (residue is only in the field
  observation) but not the resulting cover fraction, erosion multiplier or
  expected erosion rate before a pass is booked (Low - the agent must know the
  table from `lat.md/crops.md`).
- `set_tillage_system` is a free, unposted policy switch: switching to no-till
  costs nothing and only forbids `till`/`plow`. The erosion channel therefore
  has no priced downside in the policy table itself; the opportunity cost lives
  in the seedbed/weed work a till pass buys
  (`src/farmbench/engine/crop-operations.ts#tillPassQuality`,
  `#tillWeedMultiplier`), which the policy readout does not show beside the
  choice (Low design observation).

## Verdict

**Reachable and functional**: the conservation choice is a real, catalogued
input to erosion, and no-till is reachable and enforced. Discoverability of
the multipliers is the weak point.
