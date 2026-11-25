# Verification record

Audit frame: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## lat.md documents read

All non-test Markdown directly under `lat.md/` was skimmed for section intent; the implementation-map documents were read in full: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`. Domain docs consulted for this scenario:

- `lat.md/crop-operations.md`
- `lat.md/machinery-labor.md`
- `lat.md/crops.md`
- `lat.md/weather.md`
- `lat.md/scheduler.md`
- `lat.md/finance.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`

## Source modules read

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery-configure.ts`
- `src/farmbench/tools/registry/machinery-repair.ts`
- `src/farmbench/tools/registry/machinery-logistics.ts`
- `src/farmbench/tools/registry/shop.ts`
- `src/farmbench/tools/registry-work-order-harvest.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/engine/harvest.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/calibrated-livestock.ts`
- `src/farmbench/engine/shop.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/harvest-moisture.ts`
- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/workforce.ts`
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

- Whether the dual rotor/cracked loss application occurs on the same lot in a real season (source shows both writers; not probed).
- Whether a priced header mismatch can ever reach cash (activation rejects the mismatch in source).
- Whether repair downtime and cold-start failures keep enough capacity for a full harvest (not measured).
- Whether cracked-grain dockage reaches every sale outlet (source shows grade persistence, not probed).
- Persona profitability over a 365-day fixed-seed season: not measured; source-only audit cannot establish it.
- Full-season terminal-state/invariant survival across phase and year boundary: not probed.
