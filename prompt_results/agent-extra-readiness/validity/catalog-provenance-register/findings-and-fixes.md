# Findings and fixes

Re-derived on 2026-12-30 against the current tree for `prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md`.

Evidence classes: `source-verified` (file/symbol + live caller chain) and `runtime-probed` (seed-1 probe under `probes/`).

## F1 — Untagged detection depends on a 3-entry manual allowlist (High)

**Finding.** The only map from live engine constants to the register is `CATALOG_CONSTANT_BINDINGS` in `src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS` (3 entries: `EXCHANGE_FEE_BPS`, `AUCTION_COMMISSION_RATE`, `MALTING_PREMIUM_CENTS_PER_BU`). `buildCatalogBundle` calls `assertCatalogConstantBindings` over that list, and `catalogProvenanceConstantIds` adds those ids to the register projection, so an untagged entry **in the list** is caught. But nothing scans exported engine price/rate constants or catalog numeric fields to force a new constant into the list. A new price literal in `src/farmbench/engine/**` with no inventory entry and no register row is invisible to `catalogProvenanceRegister`, `assertCatalogConstantBindings` and `evaluatePublicationGate`.

**Live-caller chain.** `src/farmbench/catalog/loader.ts#buildCatalogBundle` → `src/farmbench/catalog/constant-inventory.ts#assertCatalogConstantBindings`; `src/farmbench/validity/catalog-provenance.ts#catalogProvenanceConstantIds` → `#catalogProvenanceTag`; `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` → `catalogProvenanceGate`.

**Evidence.** `probes/probe-04-untagged-injection.seed1.out` (an injected inventory entry is blocked, proving the mechanism works only for entries that reach the inventory); `probes/probe-02-bundle-and-registers.seed1.out` (3 inventory rows, 97 source rows, 103 provisional rows).

**Fix.**
- Generate/verify `CATALOG_CONSTANT_BINDINGS` from a scan of exported numeric constants under `src/farmbench/engine/**`, or add a CI test that enumerates those exports and fails when one has no `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` row.
- In `src/farmbench/catalog/loader.ts#buildCatalogBundle`, assert completeness of the inventory against that enumeration, not only that its entries have register rows.
- Add schema-driven provenance for catalog price fields (or require `provenance` on every numeric pricing field) so catalog-only price constants cannot be untagged.

## F2 — Run-bound `catalogHash` does not bind register metadata; register value can lie (High)

**Finding.** `hashCatalogBundle` (`src/farmbench/catalog/loader.ts#hashCatalogBundle`) hashes only the catalog tables; the source/provisional register is hashed separately by `hashCatalogProvenance` into `bundle.catalogProvenanceHash`. `createRun` stores only `catalogHash: catalog.hash`, and `ResultProvenanceSchema` / `AttemptRunConfigIdentity` have no `catalogProvenanceHash` field. A register value/confidence edit therefore leaves a run's `catalogHash` unchanged. In addition, the provisional value is an echoed literal: setting `EXCHANGE_FEE_BPS` register value to `999` (with consistent numeric text) is accepted by `buildCatalogBundle` while the live constant remains `1` (`probes/probe-03-hash-binding.seed1.out`, `registerValueEditAcceptedWithMismatchedValue: true`).

**Live-caller chain.** `src/farmbench/catalog/loader.ts#buildCatalogBundle` → `#hashCatalogBundle` → `src/farmbench/engine/facade.ts#createRun`; `src/farmbench/runner/results.ts#ResultProvenanceSchema`; `src/farmbench/season/orchestration.ts#AttemptRunConfigIdentity`; `src/farmbench/season/reports.ts#writeSeasonReport` (only place `catalogProvenance` is persisted).

**Evidence.** `probes/probe-03-hash-binding.seed1.out`: register edit changes provenance hash `7b4dd9… → b772e5…` but bundle hash stays `052868…` and build is accepted; `catalogValueEdit` changes bundle hash but not provenance hash.

**Fix.**
- Add `catalogProvenanceHash` to `ResultProvenanceSchema` (`src/farmbench/runner/results.ts`), `AttemptRunConfigIdentity` (`src/farmbench/season/orchestration.ts`) and the result/manifest writers, or fold `hashCatalogProvenance()` into `hashCatalogBundle`.
- In `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`, compare the attempts' `catalogHash` and provenance hash with the live `loadCatalogBundle().hash` and `catalogProvenanceRegister().provenanceHash`.
- At load, assert that provisional numeric values for engine-backed constants equal the imported exported constants (e.g. `EXCHANGE_FEE_BPS`, `AUCTION_COMMISSION_RATE`, `MALTING_PREMIUM_CENTS_PER_BU`), or derive them from the constants.

## F3 — `get_observation`'s documented provenance-gap opt-in is rejected (Medium)

**Finding.** `lat.md/catalog-domains.md#Registers and realism data` says `get_observation` appends `provenanceGapReport` when `includeProvenanceGapReport` is true in the tool arguments or invoke context. `get_observation` has no hand-written `inputSchema`; `fallbackInputSchema` (`src/farmbench/tools/registry.ts#fallbackInputSchema`) closes the schema, so the argument fails with `VALIDATION_ERROR: must NOT have additional properties`. The gap report is unreachable through the public dispatcher.

**Live-caller chain.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_observation` invoke reads `input['includeProvenanceGapReport']`) → `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `fallbackInputSchema` → `src/farmbench/runner/tool-validation.ts` → dispatcher `invokeTool`.

**Evidence.** `probes/probe-01-orientation.seed1.out` (`observationWithGapOptIn.code = "VALIDATION_ERROR"`, `hasProvenanceGapReport = false`).

**Fix.** Add an explicit `inputSchema` to the `get_observation` entry with `includeProvenanceGapReport: { type: 'boolean' }`, or expose `provenanceGapReport()` unconditionally in `get_validity_status`.

## F4 — Agent cannot see per-constant tags or the provenance hash (Medium)

**Finding.** `get_validity_status` exposes only `catalogProvenance.counts`; `get_observation` exposes only `evidenceStatusSummary` status counts. An agent cannot see which constants are provisional, which are gaps, or the `provenanceHash`. The orientation docs imply the agent can know which constants require a source or provisional tag; in fact only aggregate counts are visible.

**Live-caller chain.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_validity_status`) → `catalogProvenanceRegister()`; `get_observation` → `evidenceStatusReport()`.

**Evidence.** `probes/probe-01-orientation.seed1.out` (`validityStatusExposesConstantList = false`, `validityStatusExposesHashes = false`).

**Fix.** Include `provenanceHash`, `provisionalGaps`, `uncoveredLowConfidence` and (bounded) `constants` tags in `get_validity_status`; add the same gap fields to `evidenceStatusSummary`.

## F5 — Full seed-1 365-day dispatcher season is a ~52 minute run (Medium)

**Finding.** The completed seed-1 scripted year ran 1460 ticks (outcome `completed`, profit `-13109562` cents) but took ~52 minutes wall-clock. A 20-phase sample took ~41.8 s (~2.1 s/phase) and a first-day 4-phase sample took ~23.3 s. The provenance guarantee itself does not depend on length, but the full operational loop is a real compute obstacle for an agent expected to play a year through tool calls.

**Live-caller chain.** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`, `src/farmbench/runner/scripted.ts#runScriptedFarmYears`, `src/farmbench/runner/dispatcher.ts#invokeTool`.

**Evidence.** `probes/season-scripted-seed1.json`; `probes/probe-06-season-evidence.seed1.out` (`elapsedMs: 23294` for four phases; the 20-phase measurement was 41782 ms).

**Fix.** Profile per-phase cost (`src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/systems.ts`) and reduce fixed per-phase work; or document the required compute budget for a full 365-day run.

## F6 — Documentation drift on register counts and `standing` (Low)

**Finding.**
- `lat.md/catalog-domains.md#Registers and realism data` says 95 register rows and 78 `none` evidence kinds; the current `SOURCE_REGISTER` has 97 rows and `summarizeProvenance` reports 80 `none` (`probes/probe-02...` and `summarizeProvenance(SOURCE_REGISTER)`).
- `CatalogProvenanceRegister.standing` is typed literal `'advisory'` (`src/farmbench/validity/catalog-provenance.ts#CatalogProvenanceRegister`) and the docs call it advisory evidence, while `evaluatePublicationGate` enforces `catalogProvenanceGate` and refuses publication on untagged or stale data.

**Fix.** Update the counts in `lat.md/catalog-domains.md#Registers and realism data`; change the `standing` label/docs to reflect that the register is an enforced publication gate (or remove the gate if advisory was intended).

## Passing seams (not findings)

- Load-time register assertions are live and fail closed: `assertSourceRegister`, `assertSourceRegisterRequired`, `assertCatalogConstantBindings`, `assertProvisionalRegister`, `assertProvisionalCoverage`, `assertSourceProvenanceEvidence` are all called by `buildCatalogBundle` and all reject malformed/untagged/partial inputs (`probe-02`).
- Required source coverage is 88/88 (100%), provisional coverage of low-confidence rows is complete (`uncoveredLowConfidence: []`), and `get_validity_status` reports 0 untagged (`probe-01`, `probe-02`).
- The bundle hash is deterministic, frozen and bound into `createRun`, `restoreRun` and the dispatcher session; a catalog edit changes it (`probe-02`, `probe-03`).
- The publication gate rejects a stale provenance hash and an untagged count through the CLI (`probes/publish-evidence-*.out`).
- Registers have live settlement consumers (`src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice`, `src/farmbench/engine/perennial-blocks.ts#fastBearingProvisionalHaircutPct`).

## Severity summary

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | High | Untagged detection depends on 3-entry manual inventory; no source scan | Generate/assert inventory from engine constants or scan |
| F2 | High | Run `catalogHash` excludes register metadata; register value can disagree with live constant | Bind provenance hash into result; check live constant equality |
| F3 | Medium | `includeProvenanceGapReport` fails tool validation | Add `get_observation` inputSchema or surface gap list |
| F4 | Medium | Agent sees aggregate counts only, no tags/hash | Expose gap ids + hash in `get_validity_status` |
| F5 | Medium | 365-day dispatcher run ~52 minutes | Profile per-phase cost / document budget |
| F6 | Low | Doc counts and `standing: advisory` drift | Correct docs and label |
