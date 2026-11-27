# The mixed flower + oilseed sunflower farmer (bunches and pounds) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — the strongest technical case of the flower personas: `cut_flowers`/`sunflower_flowers` are distinct from oilseed `sunflower`, bunch and lb/bu units stay separate, the florist and oil/specialty channels reject each other’s lots, and shared field history/labor paths are generic. No per-enterprise profit split or 365-day coexistence was probed.
- **Economic viability:** Not verifiable — no fixed-seed run allocated cash/NAV between the two enterprises.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 1, Medium 3, Low 1

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Separate IDs | Partially functional | [stage-2-separate-ids.md](stage-2-separate-ids.md) |
| 3 Shared field and rotation | Partially functional | [stage-3-shared-field-and-rotation.md](stage-3-shared-field-and-rotation.md) |
| 4 Shared labor and scheduling | Partially functional | [stage-4-shared-labor-and-scheduling.md](stage-4-shared-labor-and-scheduling.md) |
| 5 Bunch versus pound inventory | Partially functional | [stage-5-bunch-versus-pound-inventory.md](stage-5-bunch-versus-pound-inventory.md) |
| 6 Channel separation | Partially functional | [stage-6-channel-separation.md](stage-6-channel-separation.md) |
| 7 Profit allocation | Not verifiable | [stage-7-profit-allocation.md](stage-7-profit-allocation.md) |
| 8 Repeatability | Not verifiable | [stage-8-repeatability.md](stage-8-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** stale premise denies implemented flower enterprise
2. **MX-04 (Medium):** no flower variety rows for get_variety_ranking
3. **MX-05 (Low):** flower and oilseed lots share the L- id prefix

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
