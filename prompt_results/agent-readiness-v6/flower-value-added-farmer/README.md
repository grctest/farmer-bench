# The flower value-added farmer (bouquets, wreaths, dried stems) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — bouquet, wreath and dried-flower lines are registered, raw bunches convert through the catalog net-weight contract, batches mint positive `processed_*` lots with persisted lineage, and one-time spoilage is enforced at sale. Packaging has no state effect and no runtime batch/sale cycle was executed.
- **Economic viability:** Not verifiable — line capital, labour, energy, spoilage and finished-good margin were not measured at a fixed seed.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 1, Medium 4, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Raw stem supply | Partially functional | [stage-2-raw-stem-supply.md](stage-2-raw-stem-supply.md) |
| 3 Capital lines | Partially functional | [stage-3-capital-lines.md](stage-3-capital-lines.md) |
| 4 Bouquet/wreath/dry batching | Partially functional | [stage-4-bouquet-wreath-dry-batching.md](stage-4-bouquet-wreath-dry-batching.md) |
| 5 Shelf life and packaging | Partially functional | [stage-5-shelf-life-and-packaging.md](stage-5-shelf-life-and-packaging.md) |
| 6 Value-added sales | Partially functional | [stage-6-value-added-sales.md](stage-6-value-added-sales.md) |
| 7 Spoilage and lineage | Partially functional | [stage-7-spoilage-and-lineage.md](stage-7-spoilage-and-lineage.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** stale premise denies implemented flower enterprise
2. **VA-04 (Medium):** packaging has no live state effect
3. **VA-05 (Medium):** no flower-specific finished-good lineage view

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
