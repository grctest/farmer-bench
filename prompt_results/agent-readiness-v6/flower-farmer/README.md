# The cut-flower farmer (annual repeat-cut bunch enterprise) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — the complete technical flower loop is present in current source (crop ids, bunch units, cut windows, repeat cuts, grading, holding, florist/cull channels, contracts, ledger/NAV and cut-ledger invariants); it has not been exercised at runtime and several persona-specific seams are absent (see findings).
- **Economic viability:** Not verifiable — no fixed-seed flower run was executed; `README.md:3` reports a whole-farm scripted driver, not this persona, and proves nothing about flower economics.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 1, Medium 3, Low 1

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Establishment | Partially functional | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 Bloom and tending | Partially functional | [stage-3-bloom-and-tending.md](stage-3-bloom-and-tending.md) |
| 4 First cut | Partially functional | [stage-4-first-cut.md](stage-4-first-cut.md) |
| 5 Repeat cuts | Partially functional | [stage-5-repeat-cuts.md](stage-5-repeat-cuts.md) |
| 6 Bunch grading and cooling | Partially functional | [stage-6-bunch-grading-and-cooling.md](stage-6-bunch-grading-and-cooling.md) |
| 7 Florist sale | Partially functional | [stage-7-florist-sale.md](stage-7-florist-sale.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** prompt/previous audits deny the flower enterprise that current source implements
2. **FF-04 (Medium):** no dedicated cooler asset or flower storage invariant
3. **AUD-02 (Medium):** floweringHeatGroup returns undefined for flower ids

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
