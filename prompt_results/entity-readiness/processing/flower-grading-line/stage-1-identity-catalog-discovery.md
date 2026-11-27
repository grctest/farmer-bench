# Stage 1 — Identity, catalog and discovery

Verdict: **Not functional**. `PROCESSING_LINES` has five dairy/preserve lines and no flower line; `POSTHARVEST_LINES` has generic wash/cool/grade lines with no bunches.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No `flower_grading_line` key in `PROCESSING_LINES:38` or `POSTHARVEST_LINES:29` |
| Reachable | Fail | No build action argument for a flower line |
| Executed | Fail | `buildProcessingLine:427` cannot build an unknown kind |
| Effective | Fail | No stages grade→cool→pack or bunch capacity |
| Observable and recoverable | Fail | No flower line status |
| Settled and durable | Fail | No NAV-bearing line |
| Repeatable and economical | Fail | Nothing to repeat |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Processing lines are closed | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38` | `cheese:39`, `butter:52`, `canning:65`, `freezing:88`, `curing:111` | source-verified |
| Build is live but bounded | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:427` | Posts capital, appends NAV-bearing structure, refuses duplicate kind | source-verified |
| Postharvest lines are generic | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29` | `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, all `grade:'A'`, kg/day | source-verified |
| Line tools are exposed generically | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | Build/process/status for known kinds | source-verified |
| Registry is single | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578`, `#exportToolSchemas:802` | No flower line entry | source-verified |
| Design intent is generic | `lat.md/crop-operations.md:54-58`, `lat.md/tool-catalog.md:49` | Value-added lines documented; no flower line | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `build_processing_line`/`process_value_added_batch` are generic; no flower line id is admitted.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** `buildProcessingLine:427` resolves known kinds; flower kind absent.
4. **Engine mutation.** No line structure appended.
5. **Scheduler / Night caller.** `advanceProcessingNight:732` has no flower batch.
6. **Persisted state + invariants.** `assertValueAddedState:863` validates known lines only.
7. **Observation / alert.** `buildObservation:2280` has no flower line view.
8. **Ledger / NAV settlement.** No capital posting or NAV bucket.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-01 (Critical). See `findings-and-fixes.md`.
