# The minimum-input flower farmer (low-cost cut-stem min/max) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — cheap flower seed, direct seeding, input withholding, hand cutting, grading, holding and direct sale are all reachable through the public surface, and input omission feeds the state-derived quality ladder. There is no explicit no-cooler/lean preset, the cut posts no labor cost, and nothing was run.
- **Economic viability:** Not verifiable — a paired low-input vs high-input margin at the same seed was not executed; generic reference profit is not persona evidence.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 1, Medium 4, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Cheap establishment | Partially functional | [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md) |
| 3 No-spray / no-fert tending | Partially functional | [stage-3-no-spray-no-fert-tending.md](stage-3-no-spray-no-fert-tending.md) |
| 4 Hand cutting | Partially functional | [stage-4-hand-cutting.md](stage-4-hand-cutting.md) |
| 5 Lean grading | Partially functional | [stage-5-lean-grading.md](stage-5-lean-grading.md) |
| 6 Frugal holding | Partially functional | [stage-6-frugal-holding.md](stage-6-frugal-holding.md) |
| 7 Low-price direct sale and margin comparison | Partially functional | [stage-7-low-price-direct-sale-and-margin.md](stage-7-low-price-direct-sale-and-margin.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** stale premise denies the implemented flower enterprise
2. **MI-04 (Medium):** hand-cut labour cost not charged at the cut
3. **MI-05 (Medium):** no explicit no-cooler/lean holding mode

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
