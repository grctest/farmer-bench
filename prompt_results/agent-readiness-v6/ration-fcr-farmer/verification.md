# Verification - ration and FCR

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
- **committed-artifact** - dated repo artifacts read but not treated as current proof (prior reports in this folder).
- **runtime-probed** - none. No fixed-seed dispatcher probe was authorized; runtime behavior is **not re-probed**.
- **historical** - prior reports (RF-01/03/06/07 notes) consulted after the source pass, for ID preservation only.

## Source map read

- Registry/dispatch: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY:787`, `mutationToolArgKeys:347-368`, `availableToolsForState:955-979`, `providerVisibleTools:986-988`, `exportToolSchemas:1052-1114`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:303-331`, `fallbackArgKeysFor:1411-1430`), `src/farmbench/tools/registry-types.ts` (`normalizeToolArgKeys:358-406`), `src/farmbench/runner/tool-validation.ts` (`validateToolArgs:286-351`, `CALLER_ATTESTATION_ARG_KEYS:77-120`), `src/farmbench/runner/dispatcher.ts` (`invokeTool:924`, `invokeToolCore:1008`, idempotency `901-919`).
- Feeding: `src/farmbench/tools/livestock/registry-livestock.ts` (`feedLivestock:513-1148`, `waterLivestock:2085-...`), `src/farmbench/tools/registry/inputs.ts` (`mix_tmr:607-1195`), `src/farmbench/engine/livestock-ration.ts`, `livestock-husbandry.ts#herdDiscipline`, `livestock-reserves.ts`, `livestock-growth.ts`, `calibrated-livestock.ts`, `livestock-nutrition.ts`, `livestock-health.ts`, `livestock-depth.ts`, `livestock.ts` (`updateLivestock`, `createLivestockSystem`), `livestock-tick.ts` (`advanceHerdForTick:760-1898`), `livestock-cohorts.ts:1963`, `livestock-detail-tick.ts`.
- Sale gate: `src/farmbench/engine/livestock-sale-gate.ts`, outlets in `registry-livestock.ts`, `registry-livestock-depth.ts`, `registry-livestock-sales.ts`, `markets.ts`.
- Invariants/scoring: `src/farmbench/engine/state/invariants.ts`, `scoring.ts`.
- Docs: `lat.md/livestock-systems.md`, `nutrient-herd-detail.md`, `livestock.md`, `crops.md`, `weather.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `README.md`, `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md` and `code-quality-improvements.md` do not exist in this checkout; `lat search` returned no results (semantic search unavailable), so direct reads and `grep` were used.

## Verified (source)

- `manage_livestock action=feed` argument normalization, lot validation, integer kg, multi-lot share debits with short-lot refusal, reserve credit, hazard/copper/material-vector handling, persisted feed card.
- `evaluateRation` semantics and its Night consumer; heat intake, freeze, water sizing; bunk space in both response and Night; sorting waste; switch window; transition waiver.
- `mix_tmr` schema, mixer capability gates, component bounds, persisted TMR composition and 7-day dairy stamp.
- Water sub-actions and their charges.
- Reserve allocation/tier helpers have live callers (`livestock-cohorts.ts:1963`, `livestock-reserves.ts:846`); mortality and condition drift are consumed by the herd tick.
- Sale gate shared by sell/auction/processing/product.

## Not verified in this batch

- Any runtime behavior (dispatcher acceptance, seeded gain, 365-day FCR economics) - **not re-probed**.
- No test suite or check chain was run (workspace rules); test files were not executed.
- `lat check` was not run; no `lat.md/` edits were made.

## Queries run

- `lat search` -> no results (no semantic key); direct reads and `grep` for `feedLivestock`, `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `heatIntakeFactor`, `thermalBandsForDay`, `sizeWater`, `allocateSequentialShares`, `hungerTierForShare`, `dailyMortality`, `conditionDrift`, `mix_tmr`, `vaccinateHerd`, `livestockSaleGate`, `fedTMRUntilDay`.
- Python one-liners reading `src/farmbench/tools/input-schema-fallbacks.json` (data inspection only).

## Environment limitations

- None observed: the workspace mount was readable; no EIO retries were needed.
- Semantic search unavailable (no API key); tooling limitation, not a source finding.

## Deliverable set

`README.md`, `01-orientation.md`, `02-mix-design.md`, `03-weather-water.md`, `04-delivery-discipline.md`, `05-growth.md`, `06-hazards.md`, `07-profit.md`, `findings-and-fixes.md`, `verification.md`.
