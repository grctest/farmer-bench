# Stage 3 — Advisory separation — `herbicide-carryover`

Decay is live, but no planting-decision gate consumes the residue. The planting gate is a separate label-derived `plantBackUntilDay`/`plantBackRequiredDays` stamp written at spray completion and enforced by work-order label checks. Carryover only reduces planting fitness and yield; it never blocks or delays a planting order.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `plantBackUntilDay` stamped from label interval at spray completion | source-verified | PASS | src/farmbench/engine/crop-operations.ts:780-797 |
| Planting gate uses label stamp, not carryover residue | source-verified | FINDING (High) | src/farmbench/tools/registry-work-order-planting.ts:693-696, :1408-1410; src/farmbench/tools/work-order-label-checks.ts:44-45,78-79 |
| Carryover reaches planting fitness but does not block planting | source-verified | FINDING (High) | src/farmbench/engine/crop-completion.ts:719-725 |
| No advisory carryover projection exists | source-verified | PASS (no gap here) | grep: no `projectHerbicideCarryover` symbol |
| Live decay is the only carryover trajectory | source-verified | PASS | src/farmbench/engine/agronomy.ts:886 |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (field_work, `*`) requires `field_id`/`fieldId`, `crop`/`cropId`, `seed_units`/`seedUnits` (registry.ts#REQUIRED_TOOL_ARGS:276-280). `spray_field` as source; no tool consumes carryover as an input.
- **Registration and availability predicate.** `plant_field` single-registered, provider-visible; the plant-back gate runs in the planting work-order handler, not as a hidden prerequisite.
- **Handler.** `createPlantingWorkOrder` → label checks → `spray_plant_back` reason from `field.plantBackUntilDay`; carryover is never read in this path (grep of `herbicideCarryover` shows no planting handler hits).
- **Engine mutation.** Planting completion multiplies fitness by `(1 − 0.15×carryover)` (crop-completion.ts:725) — a silent yield haircut, not a refusal.
- **Scheduler/Night caller.** Night agronomy decays residue; scheduler completes planting orders.
- **Persisted state and invariants.** Both `herbicideCarryover` and `plantBack*` persist on the field; no invariant ties them together.
- **Observation/alert.** `get_field_status` exposes residue and `sprayApplications` but no plant-back-vs-residue reconciliation; no alert.
- **Ledger/NAV settlement.** Fitness haircut flows to graded lot value; no carryover-specific posting.
- **Exact source symbols.** crop-operations.ts:780-807; registry-work-order-planting.ts:693-696, :1408-1410; work-order-label-checks.ts:44-45, :78-79, :275-285; crop-completion.ts:719-725; agronomy.ts:886.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — the missing planting gate is the core gap the prompt asks to expose; carryover is a yield modifier, not a decision input.
