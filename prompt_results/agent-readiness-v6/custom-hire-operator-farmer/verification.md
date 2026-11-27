# Verification record

Audit frame: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## lat.md documents read

All non-test Markdown directly under `lat.md/` was skimmed for section intent; the implementation-map documents were read in full: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`. Domain docs consulted for this scenario:

- `lat.md/enterprise-economics.md`
- `lat.md/machinery-labor.md`
- `lat.md/community-welfare.md`
- `lat.md/scheduler.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`

## Source modules read

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/shop.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/registry/machinery-configure.ts`
- `src/farmbench/tools/registry/machinery-repair.ts`
- `src/farmbench/tools/registry/machinery-logistics.ts`
- `src/farmbench/engine/custom-job-market.ts`
- `src/farmbench/engine/ancillary-income.ts`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/shop.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/finance.ts`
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

- Whether contractor bookings are ever charged or executed in a real season (no Night caller in source).
- Whether accepted custom jobs change neighbour standing at runtime (source shows the standing helpers are unwired).
- Whether ancillary caps bind over a full 365-day service calendar (not probed).
- Whether machine downtime and shop bays permit enough jobs to repay capital (not measured).
- Persona profitability over a 365-day fixed-seed season: not measured; source-only audit cannot establish it.
- Full-season terminal-state/invariant survival across phase and year boundary: not probed.
