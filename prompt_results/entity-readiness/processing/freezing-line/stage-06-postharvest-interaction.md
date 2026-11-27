# Stage 6: Postharvest interaction — freezing

**Verdict: Partially functional.**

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
| Raw lot value is the batch's provenance | `src/farmbench/engine/value-added-processing.ts:693-701 (`NO_PROVENANCE`, consumedValueCents)` | source-verified | — |
| Postharvest window and graded lots | `src/farmbench/engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS:136, #processHarvestLot:397-519` | source-verified | — |
| Graded lot keeps its productId so produce aliases can accept it | `src/farmbench/engine/postharvest.ts:488-505; value-added-processing.ts#PROCESSING_LINES aliases` | source-verified | — |

## Complete trace

- **Engine boundary:** `processHarvestLot` prices a graded crop lot from `lot.valueCents/lotKg` (postharvest.ts:461-471); `processValueAddedBatch` consumes that booked value.
- **Input aliases:** PROCESSING_LINES[kind].inputAliases + `rawInputProductId` map raw ids to line input ids (value-added-processing.ts:236-244).
- **Caller label:** No caller quality/grade argument reaches the batch; grade comes from `profile.grade` or persisted flower grade.

## Findings raised in this stage

- CF6

## Regression proposals

- **Positive:** A graded raw lot's persisted value flows into the finished lot and sale price; no caller label upgrades it.
- **Negative:** A lot with `valueCents<=0` is refused with `NO_PROVENANCE`; an incompatible product id is refused with `UNKNOWN_PRODUCT`.
