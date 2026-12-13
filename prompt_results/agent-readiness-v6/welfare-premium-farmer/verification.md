# Verification - welfare premium farmer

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
- **historical** - prior reports (WP-01, WP-03) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, `mutationToolArgKeys:347-368`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`, `fallbackArgKeysFor:1411-1430`), `src/farmbench/tools/registry-types.ts` (`normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`).
- Welfare/care: `src/farmbench/engine/livestock-welfare.ts`, `care.ts`, `livestock-husbandry.ts`, `routine-husbandry.ts`, `livestock-constants.ts`.
- Housing/grazing: `housing.ts`, `housing-grazing.ts`, `grazing.ts`, `src/farmbench/tools/registry/housing.ts`.
- Processing/transport/sales: `livestock-processing.ts`, `registry-livestock-sales.ts`, `registry-livestock.ts`, `registry-livestock-depth.ts`, `markets.ts`, `animal-care.ts`.
- Tick: `livestock-tick.ts:1307-1323` (stocking), calving paths.
- Invariants/scoring: `src/farmbench/engine/state/invariants.ts`, `scoring.ts`.
- Docs: `lat.md/livestock-systems.md`, `community-welfare.md`, `livestock.md`, `enterprise-economics.md`, `compliance-trade.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- `get_welfare_report` registration and one-score consistency.
- Welfare components and their persisted inputs; premium/discount curve; buyer-standard flag; processor floor sharing the canonical minimum (WP-03 resolved).
- Care task authority, neglect flow, standing duties.
- Housing matrix, capacity/failed-barn gate, pasture assignment, rotation rest gate, stocking density penalties in the tick.
- Calving/procedure/shearing paths and their guards.
- Transport math and per-outlet application, including the missing auction violation record.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded welfare outcomes, 365-day premium economics) - **not re-probed**.
- No test suite or check chain was run (workspace rules); test files were not executed.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` for `welfareBand`, `welfarePremiumMultiplier`, `herdWelfare`, `farmWelfare`, `farmMeetsWelfareStandard`, `transportWelfare`, `careStatus`, `herdIsNeglected`, `dystociaAtCalving`, `shearingYield`, `applyWoolClip`, `HOUSING_GUIDE_MATRIX`, `checkHousingCapacity`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `processorDeliveryAcceptance`, `DELIVERY_WELFARE_FLOOR`, `recordWelfareViolation`.
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-care-ledgers.md`, `03-housing-stocking.md`, `04-husbandry.md`, `05-transport.md`, `06-premium-settlement.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
