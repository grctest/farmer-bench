# Stage 9: Profit, invariants and repeatability — freezing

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
| `runTick` asserts invariants each tick | `src/farmbench/engine/tick.ts#runTick:80-106` | source-verified | — |
| Line/batch caps enforced | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:864-869` | source-verified | — |
| NAV counts structures and lot value once | `src/farmbench/engine/scoring.ts#collectRawSums:540-565, #computeNav:757` | source-verified | — |
| No runtime 365-day probe | `This audit` | source-verified | CF6 |

## Complete trace

- **Tick / Night:** Canonical order includes `labor` -> `advanceProcessingNight`; `markets` -> settlement.
- **Scoring:** `scoreFarmRun` uses `computeNav` on opening/terminal states (scoring.ts:968-990).
- **Year boundary:** Lines and batches persist in `extendedSystems.valueAdded`; no year-scoped wipe.
- **Economics:** Not demonstrated: capital, labour, energy, spoilage and sale price are source facts; no fixed-seed season was run.

## Findings raised in this stage

- CF6
- CF7

## Regression proposals

- **Positive:** With operator authorization, a fixed-seed season builds the line, processes a lot, sells it and a second season retains line and stock with invariants holding.
- **Negative:** A second build is refused (`ALREADY_INSTALLED`) and a spoiled lot is refused at both outlets (`EXPIRED_PRODUCT`).
