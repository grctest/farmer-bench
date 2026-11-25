# Verification record

Audit frame: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## lat.md documents read

All non-test Markdown directly under `lat.md/` was skimmed for section intent; the implementation-map documents were read in full: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`. Domain docs consulted for this scenario:

- `lat.md/crops.md`
- `lat.md/crop-operations.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/precision-agronomy.md`
- `lat.md/environmental-systems.md`
- `lat.md/weather.md`
- `lat.md/scheduler.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`

## Source modules read

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/inputs.ts`
- `src/farmbench/tools/registry/manure.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/engine/nutrient-recommendations.ts`
- `src/farmbench/engine/nutrient-timing.ts`
- `src/farmbench/engine/nutrient-demand.ts`
- `src/farmbench/engine/fertilizer.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/soil-test.ts`
- `src/farmbench/engine/crop-nutrients.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/manure-application.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`

## Evidence classes used

- **source-verified**: every chain row, symbol and finding traced in the current tree (registry, fallback JSON, handlers, engine helpers, Night callers, observation and scoring seams).
- **committed-artifact**: root `README.md` / `CHANGELOG.md` published reference facts were read only as context, not treated as proof of this persona's economics.
- **historical**: prior `agent-readiness*/` reports, where consulted, used only as leads; no prior verdict treated as authority.
- No **runtime-probed** evidence exists in this audit.

## Explicit non-execution statement

No `bun test`, full check chain, CLI command, script, runtime probe, fixed-seed dispatcher run, or live model provider was executed. Dispatcher success, cash postings and profitability were not observed at runtime; where the analysis establishes a defect it is from source structure or source-derived arithmetic only.

## Source-snapshot caveat

A separate parallel session was editing source under the consolidated remediation plan A1–A16. This is a snapshot of the working tree at audit time. Planned fixes were treated as pending unless visible in the tree; any finding mapped to an action ID may already be closed in a later snapshot. Do not infer current upstream state from this document without re-reading source.

## Checks that remain unresolved

- Whether MRTN bands bind any production rate (source shows only advisory warnings).
- Whether nitrate credit decay matters over a full season (no live caller).
- Whether harvest export is capped by available pools in a real run (source shows the cap; not probed).
- Whether manure overlap is reachable in the recorded opening (no run config was probed).
- Persona profitability over a 365-day fixed-seed season: not measured; source-only audit cannot establish it.
- Full-season terminal-state/invariant survival across phase and year boundary: not probed.
