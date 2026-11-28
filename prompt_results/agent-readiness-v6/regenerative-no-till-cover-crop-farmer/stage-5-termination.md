# Stage 5 — Termination

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `terminate_intercrop` resolves once in the intercropping group; a `till` work order is the alternative cover-termination path. | src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries | source-verified | Pass |
| Reachable | Termination requires a live intercrop with minimum age; `till` is refused on no-till fields. | src/farmbench/engine/intercropping.ts#terminateIntercrop; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids | source-verified | Pass |
| Executed | `terminateIntercrop` returns N credit and residue; `applyFieldOperationCompletion` writes the field effects. | src/farmbench/engine/intercropping.ts#terminateIntercrop | source-verified | Pass |
| Effective | Cover N credit, residue, water/erosion and compaction effects reach soil and yield seams. | src/farmbench/engine/soil.ts#coverCropNitrogenCredit | source-verified | Pass |
| Observable / recoverable | Refusal on immature cover or no-till conflict gives a specific reason and enabling tool. | src/farmbench/engine/tillage-policy.ts#tillageConflictReason | source-verified | Pass |
| Settled / durable | Field/soil state validated at commit; no double-credit within a year. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | A second cover cycle is structurally available; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
