# Verification - breeding and genetics farmer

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
- **committed-artifact** - dated repo artifacts read but not treated as current proof (prior reports, docs/reference JSON).
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized; runtime behavior is **not re-probed**.
- **historical** - prior reports in this folder (F-BG-01..03) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, `mutationToolArgKeys:347-368`, `readToolArgKeys:313-344`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`, `fallbackArgKeysFor:1411-1430`), `src/farmbench/tools/registry-types.ts` (`normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`).
- Tool entries: `src/farmbench/tools/registry/advanced-systems.ts` (`get_genetics:2683-2694`), `src/farmbench/tools/registry/advanced-reproduction.ts`, `src/farmbench/tools/livestock/livestock.ts` (`manage_livestock:88-101`), `src/farmbench/tools/livestock/registry-livestock-depth.ts` (`getGeneticsStatus:915-997`, `matingRecommendations:999-1025`, `parseBreedingCandidates:1033-1073`), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`breedLivestock:221-671`, `pregnancyCheckLivestock:681-...`, `parturitionLivestock:1460-1575`), `src/farmbench/tools/registry/markets.ts` (`send_to_processing:1386-...`).
- Engines: `src/farmbench/engine/livestock-genetics.ts`, `livestock-breeding.ts`, `advanced-reproduction.ts`, `livestock-cohorts.ts`, `livestock-tick.ts`, `livestock-sale-gate.ts`, `livestock-ration.ts`, `labor-system.ts:545`.
- State/invariants: `src/farmbench/engine/state/advanced-systems-state.ts`, `herd-state.ts`, `src/farmbench/engine/state/invariants.ts`.
- Docs: `lat.md/livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- Single registration, phase and prerequisite for `get_genetics`, `get_advanced_reproduction_status`, `schedule_sync_protocol`, `transfer_embryo`, `manage_livestock`.
- Genetics advisory is ledger-sourced; caller candidates are hypothetical-only; index, pair inbreeding precedence, dam gates.
- Breed handler: species windows, rebreeding gate, readiness, natural/AI conception authority, semen fee and tank draw, forecast-only birth row, Night gestation with loss and litter accumulator.
- Manual parturition divergence from the Night path.
- Sync protocol scheduling, Night resolution, missing sire/semen persistence and missing straw fee.
- Embryo transfer gates, cost, success, donor stamp persistence and leak, forecast row arithmetic.
- Outlet pricing differences for genetics and welfare adjustments.
- Genetics ledger cap/pruning and pedigree dependence.
- Sale gate application across sell/auction/processing.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded conception rates, 365-day genetic gain) - **not re-probed**.
- No test suite or check chain was run (workspace rules); test files were not executed.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` for the named symbols (`selectMatings`, `pedigreeInbreedingPct`, `breedingReady`, `advanceHerdGestation`, `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `embryoDonorGenetics`, `resolveCalvingGenetics`, `geneticsBookValueAdjustment`, `appendGeneticsRecord`, `GENETICS_LEDGER_CAP`, `livestockSaleGate`).
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-mate-selection.md`, `03-breeding-windows.md`, `04-assisted-reproduction.md`, `05-culling.md`, `06-ledger-bounds.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
