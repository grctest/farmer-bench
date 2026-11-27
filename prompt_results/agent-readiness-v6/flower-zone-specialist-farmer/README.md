# The flower-zone specialist farmer (per-zone cuts and lot integrity) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional (under `realism_v1`) — zone planting/harvest fan-out carries per-zone flower cut ledgers, state-derived grades, bunch units and distinct lots through the same readiness gate as whole-field cuts. Under the recorded `standard` ruleset the zone path is not canonical; per-zone flower alerts/cut counters are absent; no runtime parity was measured.
- **Economic viability:** Not verifiable — no fixed-seed zoned season or per-zone revenue reconciliation was executed.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 2, Medium 3, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Zone setup | Partially functional | [stage-2-zone-setup.md](stage-2-zone-setup.md) |
| 3 Per-zone planting | Partially functional | [stage-3-per-zone-planting.md](stage-3-per-zone-planting.md) |
| 4 Per-zone cut counts | Partially functional | [stage-4-per-zone-cut-counts.md](stage-4-per-zone-cut-counts.md) |
| 5 Units and quality per zone | Partially functional | [stage-5-units-and-quality-per-zone.md](stage-5-units-and-quality-per-zone.md) |
| 6 Lot IDs and no bushel fallback | Partially functional | [stage-6-lot-ids-and-no-bushel-fallback.md](stage-6-lot-ids-and-no-bushel-fallback.md) |
| 7 Repeat-cut parity | Not verifiable | [stage-7-repeat-cut-parity.md](stage-7-repeat-cut-parity.md) |
| 8 Observation, durability, and profit | Not verifiable | [stage-8-observation-durability-and-profit.md](stage-8-observation-durability-and-profit.md) |

## Top open issues

1. **ZO-04 (High):** zone path requires opt-in realism_v1, not the recorded standard ruleset
2. **AUD-01 (High):** stale premise denies implemented flower enterprise
3. **ZO-05 (Medium):** no flower zone alert or cut-count readout

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
