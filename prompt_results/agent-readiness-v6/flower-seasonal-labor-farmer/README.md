# The flower seasonal-labor farmer (peak cutting crew and delivery commitments) — agentic-readiness audit (v6, current source)

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — hiring, ramp, skill/performance and fatigue are live and reach a flower lot’s settled value through `workerSkillFactor`; payroll, PPE and compliance are real. The specific per-cut labour charge and crew-to-florist-delivery commitment are absent, so stage 7 is Not functional and no seasonal margin was probed.
- **Economic viability:** Not verifiable — crew cost per cut and florist-window profitability were not measured at a fixed seed.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Method and evidence

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`).

Source-first: current `src/` was traced before consulting prior `agent-readiness*/` reports; those reports are **historical** leads only. No `bun test`, full check chain, CLI command, script, dispatcher probe or live model provider was run.

## Severity counts — Critical 0, High 2, Medium 3, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Peak hiring | Partially functional | [stage-2-peak-hiring.md](stage-2-peak-hiring.md) |
| 3 Scheduling cuts | Partially functional | [stage-3-scheduling-cuts.md](stage-3-scheduling-cuts.md) |
| 4 Crew development | Partially functional | [stage-4-crew-development.md](stage-4-crew-development.md) |
| 5 Fatigue, PPE, and safety | Partially functional | [stage-5-fatigue-ppe-and-safety.md](stage-5-fatigue-ppe-and-safety.md) |
| 6 Payroll and compliance | Partially functional | [stage-6-payroll-and-compliance.md](stage-6-payroll-and-compliance.md) |
| 7 Per-cut cost and delivery commitments | Not functional | [stage-7-per-cut-cost-and-delivery.md](stage-7-per-cut-cost-and-delivery.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **SL-04 (High):** no per-cut labour charge or flower cutting task — the persona’s cost edge is not settled
2. **AUD-01 (High):** stale premise denies implemented flower enterprise
3. **SL-05 (Medium):** no crew-to-florist delivery commitment

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
