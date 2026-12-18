# Verification record

## Scope and constraints honored
- **No tests or test commands were run** (no `bun test`, no check chain, no CI, no `reference:check`). Operator forbade tests to save compute.
- **No subagents / nested helpers were spawned**; all work was done in this single session.
- **No live model provider / LLM API** was invoked.
- **No fixed-seed dispatcher probe** was run — not authorized. **Runtime behavior was not re-probed.** All claims are static file/symbol evidence (`source-verified`), documentation statements (`committed-artifact`), or prompt-carried prior IDs (`historical`). No `runtime-probed` claim appears in this report.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the ten markdown files in `prompt_results/agent-readiness-v6/manure-nutrient-plan-farmer/` were written. The target folder did not exist and was created.

## Documents consulted (intent / implementation map)
Read in full: root `README.md`, `CHANGELOG.md`; `lat.md/environmental-systems.md`, `compliance-trade.md`, `crops.md`, `livestock-systems.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md/lat.md`, `provenance-integrity.md`.
Scanned headings/purpose of every remaining non-test top-level `lat.md/*.md` file (60 files total; `lat.md/tests/**` and `lat.md/.cache/**` excluded). `plans/` and `deferred/` were not read, per the prompt.
Implementation-map docs were treated as a map, not proof of runtime success.

## Source files read/searched (current code)
- Registry/plumbing: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `fallbackInputSchema`, `mutationToolArgKeys`, `canonicalizeProviderSchema`, `REQUIRED_TOOL_ARGS`, `TOOL_BY_NAME`), `runner/dispatcher.ts#invokeToolCore`, `runner/tool-validation.ts`, `tools/input-schema-fallbacks.json`.
- Compliance/tool entries: `tools/registry/compliance.ts`, `tools/registry/manure.ts`, `tools/registry/manure-storage.ts`, `tools/registry/soil-amendments.ts`, `tools/registry/observe.ts`, `tools/registry/observability.ts`, `tools/registry/finance-filings.ts`.
- Engine: `engine/manure-management.ts`, `engine/manure-application.ts`, `engine/manure-storage.ts`, `engine/compliance.ts`, `engine/soil-amendments.ts`, `engine/crop-nutrients.ts`, `engine/finance-system.ts`, `engine/finance/lending-night.ts`, `engine/finance/compliance-night.ts`, `engine/elevator.ts`, `engine/scoring.ts`, `engine/scoring-nav-helpers.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/calibrated-livestock.ts`, `engine/scenario.ts`, `engine/run-config.ts`, `engine/facade.ts`, `catalog/data/animals/animals.json`, `catalog/data/products/livestock.json`, `runner/scenario-library.ts`, `runner/play.ts`.
- Invariants: `engine/state/manure-invariants.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants-notice-dedup.ts`.
- Full-source searches performed for: `manureVariances` writers, duplicate tool-name declarations, `manureApplicationRecords` pruning/id minting, notice dedup, MMP grace call sites.

## What was verified, and how

| Item | Evidence class | Result |
|---|---|---|
| Single registry entry per audited tool; no placeholders/shadow registrations | source-verified | Pass — zero duplicate `name:` declarations across `tools/**/*.ts`; `TOOL_BY_NAME` throws on duplicates at construction |
| Provider-visible schemas admit handler args/aliases | source-verified | Pass — generated schemas built from `fallbackArgKeysFor` narrowed by description; declared `manage_manure` schema includes `action`/`verb` and per-action conditional keys |
| Phase locks / Night non-interactive mutation block | source-verified | Pass — `dispatcher.ts#invokeToolCore` rejects non-read calls with `PHASE_NOT_ALLOWED` |
| Applicability uses greater of design+storage and live herd AU | source-verified | Pass — `manureManagementStatus` `effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits)` |
| Fee caps / initial fee / construction fee / retention | source-verified | Pass — constants and filing writer match docs |
| Cadence helpers have live callers | source-verified | Pass — `mmpPIndexUpdateDue`, `mmpSoilTestDue`, `mmpSoilSamplesRequired`, `mmpAnniversaryMonthDue` called by `mmpCadenceStatus` from `manureManagementStatus` |
| Storage fill from single herd-pool delta; applications consume stored mass | source-verified | Pass — `appliedTodayKg` skips `storageDrawn` records |
| Overflow fine charged once per episode | source-verified | Pass — `manureOverflowMarks` (MF-04 resolved) |
| Compost routes through `applySoilAmendment` | source-verified | Pass — `manure-storage.ts#1006` (MF-07 resolved) |
| Winter/setback inputs are state-derived; caller variants echoed | source-verified | Pass — with caveat MF-08 (no variance issuer) and MF-10 (weather basis) |
| Gross vs efficacy-scaled nutrients applied exactly once | source-verified | Pass — record gross + `efficacyFactor`, soil scaled once; `validateManureApplicationRecordUnits` enforces mass balance |
| `settlementSweepsNight` calls `sweepMmpDeadlines`; `createFinanceSystem` also calls `advanceManureStorageNight` | source-verified | Pass — `lending-night.ts#126`, `finance-system.ts#183/186` |
| Ledger balanced; NAV includes manure facility + compliance liability; invariants check storage/filings/mass | source-verified | Pass |
| Annual MMP update reachable inside 365-day horizon | source-verified | **Impossible** — MF-09 (source-derived arithmetic) |
| Emergency DNR variance obtainable via public tools | source-verified | **No writer found** — MF-08 |
| Haul distance state-derived | source-verified | **No** — MF-11 |
| Opening live herd large enough to exercise volume loops | source-verified | **No** — MF-15 |

## What was NOT verified
- No dispatcher run, no tool invocation, no deterministic replay, no state hash, no NAV number, no profitability outcome.
- No proof that a seeded full-season attempt reaches terminal state without harness faults.
- No proof that any recovery path succeeds at runtime; recovery findings are handler/symbol level only.
- Seeded profitability (seed 1 or any seed) was not computed. The generic reference year is not applicable to this persona.

## Evidence-class summary for material claims in this report
- **source-verified:** all stage matrices, all findings, all "resolved since prior audit" claims.
- **committed-artifact:** design intent statements quoted from `lat.md/*` and `README.md`/`CHANGELOG.md`; dated evidence, not proof of current runtime behavior.
- **runtime-probed:** none.
- **historical:** MF-01/MF-03/MF-04/MF-06/MF-07 prior IDs and statuses from the prompt's "Current implementation notes (post-remediation)"; the matching v6 report folder did not exist, so no prior file was consulted.

## Final verdict
**Partially functional.** Technical support for the storage→application→compost→settlement loop is source-verified, but three advertised capabilities are dead or unreachable (MF-08, MF-09, MF-15) and four further mechanics are partially broken (MF-01, MF-10, MF-11, MF-12). Economic viability is not verifiable from source, and the opening scenario does not supply the live manure volume the persona requires.
