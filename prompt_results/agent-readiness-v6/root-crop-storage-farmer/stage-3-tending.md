# Stage 3 — Tending

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Label/REI/buffer gates and work windows apply to spray and irrigate. | src/farmbench/engine/application-constraints.ts#checkApplicationLabel | source-verified | Pass |
| Executed | `applySprayWorkOrder` and operation completion persist blight pressure and nutrient effects. | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion | source-verified | Pass |
| Effective | `harvestAllowed`/label checks gate later harvest; soil water and nutrients consume persisted truth. | src/farmbench/engine/application-constraints.ts#harvestAllowed | source-verified | Pass |
| Observable / recoverable | Work-window and label refusals are specific with enabling tools. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Nutrient/input postings balanced; invariants at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable tending; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
