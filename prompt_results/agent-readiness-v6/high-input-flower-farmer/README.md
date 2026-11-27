# The high-input premium flower farmer (protected, irrigated, contracted stems) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — protected structures, greenhouse climate, irrigation/fertigation work orders, generic pollination factors, premium grading, cold holding and a bunch-denominated florist contract are live. The advertised plug/transplant establishment is dead for flowers and no flower-specific pollination/cooler contract exists; no paid input was proven to reach settlement at runtime.
- **Economic viability:** Not verifiable — structure capital, nightly energy, plugs, pollination and cooling payback were not measured in a fixed-seed run.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 2, Medium 3, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Transplants | Not functional | [stage-2-transplants.md](stage-2-transplants.md) |
| 3 Protection and climate | Partially functional | [stage-3-protection-and-climate.md](stage-3-protection-and-climate.md) |
| 4 Irrigation and fertility | Partially functional | [stage-4-irrigation-and-fertility.md](stage-4-irrigation-and-fertility.md) |
| 5 Bloom pollination | Partially functional | [stage-5-bloom-pollination.md](stage-5-bloom-pollination.md) |
| 6 Premium cutting and grading | Partially functional | [stage-6-premium-cutting-and-grading.md](stage-6-premium-cutting-and-grading.md) |
| 7 Cooling and florist contracts | Partially functional | [stage-7-cooling-and-florist-contracts.md](stage-7-cooling-and-florist-contracts.md) |
| 8 Profit and payback | Not verifiable | [stage-8-profit-and-payback.md](stage-8-profit-and-payback.md) |

## Top open issues

1. **HI-04 (High):** no flower transplant crop — paid plugs cannot establish a stand
2. **AUD-01 (High):** stale premise denies implemented flower enterprise
3. **AUD-02 (Medium):** floweringHeatGroup undefined for flowers

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
