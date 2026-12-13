# Verification - manure and nutrient plan

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `42` (recorded setup; no run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | "standard diversified farm" via `buildStartingState` |
| Horizon | 365 days |
| Date of audit | 2026-12-13 |

## Evidence classes

- **source-verified** - read from current source at the cited symbol (all findings).
- **committed-artifact** - dated repo artifacts read but not treated as current proof (prior reports).
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized; runtime behavior is **not re-probed**.
- **historical** - prior reports (MF-01..07) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, `mutationToolArgKeys:347-368`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`), `src/farmbench/tools/registry-types.ts` (`normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`, Night block `1164-1184`).
- Manure: `src/farmbench/tools/registry/manure.ts`, `manure-storage.ts`, `src/farmbench/engine/manure-management.ts`, `manure-application.ts`, `manure-storage.ts`, `soil-amendments.ts`.
- Compliance: `src/farmbench/engine/compliance.ts` (`sweepMmpDeadlines:626-779`), `src/farmbench/tools/registry/compliance.ts` (`fileManureManagementPlan:64-277`, generic filing `630-691`).
- Night: `src/farmbench/engine/finance-system.ts` (`createFinanceSystem`), `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `finance/obligations-night.ts`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`33-50`).
- Invariants/scoring: `src/farmbench/engine/state/invariants.ts:578-602`, `state/invariants-extra.ts#assertManureStorageState`, `scoring.ts#computeNav`.
- Docs: `lat.md/environmental-systems.md`, `compliance-trade.md`, `crops.md`, `livestock-systems.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- AU applicability (max of design+storage and herd), thresholds, fee quotes/arrears, cadence window and status fields.
- MMP initial/annual filing prerequisites, fee charging, plan persistence, retention, simulation-only flags.
- Storage registration cost, Night fill from the pool delta, headroom clamp, once-per-episode overflow fine, compost cure.
- Application validation, state-derived winter/setback inputs, gross-versus-scaled nutrient split, violations, synchronous pool draw and unverified storage draw.
- Construction-review sweep and the two cadence authorities.
- Haul cap and priced haul, compost pile/turn/apply routing.
- Generic filing penalty inputs.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded inspection outcomes, 365-day economics) - **not re-probed**.
- No test suite or check chain was run (workspace rules); test files were not executed.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` for `manureManagementStatus`, `mmpCadenceWindow`, `mmpCadenceStatus`, `MMP_ANIMAL_UNIT_THRESHOLD`, `sweepMmpDeadlines`, `MMP_LATE_PENALTY`, `recordConstructionReview`, `registerManureFacility`, `advanceManureStorageNight`, `manureReconciliation`, `drawManureFromStorage`, `removeManureFromPool`, `manureWinterSpreadAssessment`, `manureSetbackCheck`, `manureIncorporationTiming`, `applyFinishedCompost`, `haulManure`.
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-plan-fees.md`, `03-storage.md`, `04-application.md`, `05-haul-compost.md`, `06-deadlines.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
