# The seed-production farmer (seed SKUs as the product) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — all five named seed-production symbols are live with real callers: approved-SKU identity, isolation/refuge purity gates, a 50,000c saved-seed fine with a planting block, a registered `relicense_seed` action that requires a persisted receipt, and specialty-path settlement. Trust gaps remain around a caller-supplied saved-seed flag and fine idempotency; nothing was run.
- **Economic viability:** Not verifiable — seed-lot premium cash, a second seed year and terminal invariants were not probed.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 0, Medium 1, Low 2

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Identity and isolation | Partially functional | [stage-1-identity-and-isolation.md](stage-1-identity-and-isolation.md) |
| 2 Purity gates | Partially functional | [stage-2-purity-gates.md](stage-2-purity-gates.md) |
| 3 Saved seed | Partially functional | [stage-3-saved-seed.md](stage-3-saved-seed.md) |
| 4 Relicensing | Partially functional | [stage-4-relicensing.md](stage-4-relicensing.md) |
| 5 Profit and recurrence | Not verifiable | [stage-5-profit-and-recurrence.md](stage-5-profit-and-recurrence.md) |

## Top open issues

1. **SP-01 (Medium):** saved-seed block partly caller-flagged and fine lacks idempotency
2. **SP-02 (Low):** no certified-seed NAV bucket
3. **SP-03 (Low):** seedSkuGateMet passes when no programme id

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
