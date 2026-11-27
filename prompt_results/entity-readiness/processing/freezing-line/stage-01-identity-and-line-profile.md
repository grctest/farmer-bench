# Stage 1: Identity and line profile — freezing

**Verdict: Fully functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Profile is one row in `PROCESSING_LINES`; `MAX_PROCESSING_LINES=6` is also enforced in invariants | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES (44), #MAX_PROCESSING_LINES (277); src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState (864)` | source-verified | — |
| Exactly one registry entry for each tool; duplicate names rejected at construction | `src/farmbench/tools/registry.ts#TOOL_REGISTRY (578), #TOOL_BY_NAME (635-644)` | source-verified | — |
| Tool schemas are exported from provider-visible tools; placeholder tools are hidden | `src/farmbench/tools/registry.ts#providerVisibleTools (736), #exportToolSchemas (802)` | source-verified | — |
| State availability filters phase, `available`, prerequisite domain and livestock-only set | `src/farmbench/tools/registry.ts#availableToolsForState (714)` | source-verified | — |
| Dispatcher validates then normalizes then invokes the handler | `src/farmbench/runner/dispatcher.ts#invokeTool (832), #invokeToolCore (915), src/farmbench/tools/registry-types.ts#normalizeToolArgKeys (325)` | source-verified | — |
| Profile row matches the prompt values | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES (see README table)` | source-verified | — |

## Complete trace

- **Public tool / schema:** `get_value_added_status` (reg-value-added-processing.ts:91, phase '*', readOnly) publishes `profiles: PROCESSING_LINES`.
- **Registration:** One entry per tool; TOOL_REGISTRY:578/635-644; domain `field_work`, phase M/A/E.
- **Availability:** availableToolsForState:714; no domain prerequisite for these tools.
- **Engine:** `PROCESSING_LINES` is a constant record; `isProcessingLineId` guards builds.
- **Invariants:** `assertValueAddedState` enforces <=6 lines (invariants-extra.ts:864-869).
- **Observation:** Status exposes profiles, lines, batches and finished lots.

## Findings raised in this stage

- None beyond the pack-level findings.

## Regression proposals

- **Positive:** Status output includes the audited profile with all published fields and a single registry entry exists.
- **Negative:** An unknown kind is rejected with `UNKNOWN_PRODUCT` at the tool handler (reg-value-added-processing.ts:31-32).
