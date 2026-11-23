# Findings and fixes — lat.md backlink coverage

Severity-ranked findings from a source-verified, read-only audit of FarmBench's `lat.md/` backlink contract. Every claim below was checked against the actual file and line; every "Fix" is a **proposal only** — no source, test, config, `lat.md/`, README, plan, deferred doc, or generated file was edited. Cross-references point to the six step documents in this folder.

The graph is broadly healthy: 2,397 source links across non-test docs, 2,294 of them symbol-specific, 538 of 574 source files carrying `@lat:` comments. The failures are concentrated in stale link targets, one-way links into zero-backlink modules, and a few bare-named symbols.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Six `[[src/...#symbol]]` links point at symbols that no longer exist in the named file; `lat check` fails. | 3, 6 |
| F-02 | **Critical** | 24 source modules have zero `@lat:` backlinks while docs link into ~89 of their symbols — the graph is one-way and `lat refs` cannot find them. | 1, 2, 5 |
| F-03 | **High** | Four named anchors (`snapshot`, `orchestrateSeason`, `loadCatalogBundle`, `runProviderDay`) are linked from prose but have no backlink of their own; nearby `@lat:` comments attach to neighbouring symbols. | 1, 4 |
| F-04 | **High** | 21 exported symbols are named as bare code spans in prose with neither a `#symbol` link nor a source `@lat:` backlink. | 1, 2, 3 |
| F-05 | **High** | `lat.md/agent-readiness.md:49` contains a dangling repository-path wiki link; `lat check` fails. | 6 |
| F-06 | Medium | 103 whole-file source links remain; a concrete subset names a specific exported symbol and should be narrowed. | 3 |
| F-07 | Medium | `lat.md/navigation.md` reaches only 10 anchors; none of the 24 documented zero-backlink subsystems is reachable from a task description. | 5 |
| F-08 | Medium | `lat.md/agent-readiness.md:63` leading paragraph is 489 characters (max 250); one more violation exists in guardrailed `lat.md/tests/**`. | 4, 6 |
| F-09 | Info (blocker) | `bun run check` fails at `lint` (42 errors, 295 warnings) before any downstream gate runs; pre-existing and unrelated to backlinks. | 6 |
| F-10 | Info (out of scope) | Six `lat check` errors live in `tests/**` and `lat.md/tests/**`; recorded with proposed fixes but excluded from this prompt's implementation scope. | 6 |

---

## F-01 — Critical — six broken source-symbol links

- **Evidence:** `lat check` reports six "symbol ... not found" errors. The symbols exist, but in different modules:
  - `lat.md/weather.md:29` links `weather.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule`, `#activeCompoundDisasters`; definitions are `src/farmbench/engine/weather-compound-disasters.ts:36`, `:165`, `:198`.
  - `lat.md/machinery-labor.md:29` links `labour-management.ts#resignationRisk` and `#moraleBand`; definitions are `src/farmbench/engine/crew-morale.ts:12` and `:5`.
  - `lat.md/tool-domains.md:47` links `registry-livestock-bees-actions.ts#manageBeesStorage`; definition is `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:16`.
- **Effect:** the knowledge graph's most important promise — that a link resolves to the code owning the behavior — is false in six places. `lat check` is red, so no team can use it as a gate for new backlinks.
- **Fix:** in `lat.md/weather.md:29`, replace the three `weather.ts` targets with `[[src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS]]`, `#compoundDisasterSchedule`, and `#activeCompoundDisasters` (same file). In `lat.md/machinery-labor.md:29`, replace with `[[src/farmbench/engine/crew-morale.ts#resignationRisk]]` and `[[src/farmbench/engine/crew-morale.ts#moraleBand]]`. In `lat.md/tool-domains.md:47`, replace with `[[src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage]]`. No runtime code changes.

## F-02 — Critical — one-way links into 24 zero-backlink modules

- **Evidence:** 36 of 574 source files have no `@lat:` comment. Cross-referencing those against all non-test doc links found **24 that prose links into**: `calibrated-livestock.ts` (16 links), `calibrated-finance.ts` (14), `calibrated-weather.ts` (12), `power-system.ts` (6), `owner-lifecycle.ts` (5), `parcel-transfers.ts` (5), `infrastructure-assets.ts` (5), `animal-enterprises.ts` (5), `variable-irrigation.ts` (3), `crop-plan.ts` (2), plus 14 more (full list in [step-1-inventory.md](step-1-inventory.md)). `lat_refs("src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND")` returned `No references found.` even though `lat.md/land-water.md:11` links that exact symbol.
- **Effect:** `lat check` passes these links because the targets exist, but `lat refs` and backlink navigation cannot discover the owning section from source. A future session reading e.g. `calibrated-finance.ts` sees no `@lat:` pointer and cannot tell which doc owns `CALIBRATED_TAX` or `STORY_COUNTY_LAND`; the contract in `lat.md/lat.md:5` ("Source modules carry `// @lat:` backlinks") is broken for these modules.
- **Fix:** add `@lat:` comments adjacent to the linked declarations in each of the 24 modules, pointing to the section whose prose already describes them. Worked examples: at `src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND` add `// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]`; at `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` add `// @lat: [[livestock#Livestock and apiary#Apiary]]`; at `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` add `// @lat: [[land-water#Land, leases, and water#Farm utilities]]`; at `src/farmbench/engine/power-system.ts#advancePowerNight` add `// @lat: [[land-water#Land, leases, and water#Farm utilities]]`. Repeat for the remaining ~85 symbol links using the section that contains each prose mention. Do not add new sections.

## F-03 — High — four anchors lack an own backlink

- **Evidence:**
  - `src/farmbench/engine/facade.ts:312` `snapshot` — the `@lat:` at `:291` documents `navSnapshot` (`:299`).
  - `src/farmbench/season/orchestration.ts:177` `orchestrateSeason` — `@lat:` at `:36-37` documents `AttemptManifest` (`:39`); no comment before `:172`.
  - `src/farmbench/catalog/loader.ts:167` `loadCatalogBundle` — `@lat:` at `:114-115` documents `LoadCatalogOptions` (`:118`).
  - `src/farmbench/providers/session.ts:313` `runProviderDay` — `@lat:` at `:283-284` documents `dayEvidenceFields` (`:286`).
  All four are linked from prose: `lat.md/architecture.md:19` (`snapshot`), `:19`/`navigation.md:23` (`orchestrateSeason`), `lat.md/architecture.md:19`/`navigation.md:41` (`loadCatalogBundle`), `navigation.md:35` (`runProviderDay`).
- **Effect:** these are the run-lifecycle anchors the spec (section 4) and `navigation.md` tell agents to open first. Source-side navigation from each anchor is missing even though the doc side resolves.
- **Fix:** add (do not remove the neighbouring comments) immediately before each declaration:
  - `facade.ts` before `:312`: `// @lat: [[architecture#Architecture#Run lifecycle]]` and `// @lat: [[navigation#Navigation guide#Simulation and state]]`.
  - `orchestration.ts` before `:172`: `// @lat: [[scoring#Scoring and benchmark#Season orchestration]]` and `// @lat: [[navigation#Navigation guide#Scoring, seasons, and validity]]`.
  - `loader.ts` before `:167`: `// @lat: [[architecture#Architecture#Run lifecycle]]` and `// @lat: [[navigation#Navigation guide#Data and configuration]]`.
  - `session.ts` before `:308`: `// @lat: [[navigation#Navigation guide#Persistence and providers]]` and `// @lat: [[scoring#Scoring and benchmark#Season orchestration]]`.

## F-04 — High — 21 exported symbols named in prose but neither linked nor backlinked

- **Evidence:** a scan of backtick spans in non-test docs cross-checked against real exports and `#symbol` links found 21 survivors, all with no `@lat:` in a 15-line look-back window. Examples: `HEAT_STRESS_TEMP_C` (`safety-system.ts:33`, prose `lat.md/environmental-systems.md:29`); `resolveOwnerExposure` (`owner-exposure.ts:149`) and `OWNER_CAPABILITY_TOOLS` (`:137`) at `community-welfare.md:53`; nine `assert*` validators exported by `src/farmbench/engine/state/invariants-extra.ts` (including `:483,:557,:707,:1205,:1245,:1277,:1314,:1372`) at `lat.md/invariants.md:17`; `failedInfrastructureKinds`, `FAILED_BARN_CAPACITY_LOSS_HEAD`, `failedStorageSpoilageFactor` (`infrastructure-assets.ts:312,:298,:304`) at `land-water.md:55`; `fullConditionValueCents` (`machinery.ts:234`) at `machinery-labor.md:11`; `drenchEfficacy` (`livestock-husbandry.ts:616`) and `vaccineEfficacy` (`herd-work.ts:363`) at `livestock-systems.md:79`; `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:281`) at `scheduler.md:55`; `useAutomationAsset` (`automation-assets.ts:281`) at `scheduler.md:61`; `runLifecycleDriver` (`lifecycle-drivers.ts:743`) at `agent-readiness.md:95`. Complete table: [step-2-section-coverage.md](step-2-section-coverage.md).
- **Effect:** these are described in prose but are invisible to symbol-level navigation in both directions; readers must guess filenames, which is exactly what the spec aims to prevent.
- **Fix:** for each row of the step-2 table, (a) add a `// @lat:` comment at the declaration pointing to the already-existing section listed there, and (b) replace the backtick code span with the full `[[src/path.ts#symbol]]` wiki link. No new section or prose is required.

## F-05 — High — dangling repository-path link

- **Evidence:** `lat check` reports `lat.md/agent-readiness.md:49: broken link [[<path>/README.md]] — repository file or directory ... not found`. The target path is a non-existent nested README; the sibling repository-path links on lines 55 and 61 resolve. The literal audit-folder path is intentionally not reproduced here per the spec's scope guardrail; rerun `lat check` for the exact text.
- **Effect:** one of the 14 `lat check` errors; a reader following the link lands nowhere.
- **Fix:** in `lat.md/agent-readiness.md:49`, delete the dangling wiki link and leave the sentence as plain text (or repoint it to an existing in-scope `lat.md/` section). The fix must **not** reintroduce any reference to a non-project audit folder, per the spec's guardrail.

## F-06 — Medium — whole-file links where a symbol is named

- **Evidence:** 94 distinct whole-file source links (103 occurrences) versus 2,294 symbol links. Most whole-file links are legitimate (barrels, module families). Concrete gaps are listed in [step-3-link-specificity.md](step-3-link-specificity.md): `lat.md/invariants.md:17` pairs `[[src/farmbench/engine/state/invariants-extra.ts]]` with nine backticked `assert*` symbols exported by that exact file; `lat.md/land-water.md:55` pairs `[[src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS]]` with three bare symbol names from the same file; `lat.md/agent-readiness.md:95` has whole-file links to `tools/registry/markets.ts` and `tools/registry/inputs.ts` while attributing behavior to `marketsToolEntries` (`markets.ts:174`) and `inputsToolEntries` (`inputs.ts:26`).
- **Effect:** readers get a whole file instead of the specific declaration; combined with F-02/F-04 this weakens the "narrowest source location" contract.
- **Fix:** apply the exact before/after conversions in step 3 (nine `assert*` links, three infrastructure links, two calibration constants, the two owner-exposure symbols, `fullConditionValueCents`, `FOREMAN_TASK_ALLOWLIST`, `useAutomationAsset`, `drenchEfficacy`, `vaccineEfficacy`, `runLifecycleDriver`, `marketsToolEntries`, `inputsToolEntries`). Keep module-level links only where the prose truly names the module.

## F-07 — Medium — navigation does not reach the documented subsystems

- **Evidence:** `lat.md/navigation.md` has 7 task sections and 10 source links, all to the standard anchors; a grep for the 24 zero-backlink modules returned `NO` for every one (checked: `calibrated-finance`, `calibrated-livestock`, `calibrated-weather`, `infrastructure-assets`, `owner-lifecycle`, `parcel-transfers`, `animal-enterprises`, `power-system`, `observe-alerts`, `lifecycle-drivers-environmental`, `automation-effects`, `weather-compound-disasters`).
- **Effect:** a task mentioning calibration, infrastructure failure, grid power, owner health, drivers/lenses, or automation cannot find its entry point from the documented navigation surface.
- **Fix:** add the five proposed sentences from [step-5-navigation.md](step-5-navigation.md) to the existing `Simulation and state`, `Tools and agent behavior`, `Scoring, seasons, and validity`, `Domain systems`, and `Persistence and providers` sections. All target symbols were verified to exist. No new section needed.

## F-08 — Medium — overlong leading paragraph

- **Evidence:** `lat check`: `lat.md/agent-readiness.md:63` section `V3 findings remediation (current implemented state)` leading paragraph is 489 characters (max 250). Independent measurement confirmed 489 and found no other non-test violation.
- **Effect:** the section overview used in search results and command output is a wall of text; the graph's discovery layer becomes noisy.
- **Fix:** replace the first paragraph at `lat.md/agent-readiness.md:65` with the 223-character text in [step-4-leading-paragraphs.md](step-4-leading-paragraphs.md); leave the detailed enumeration that follows untouched. The second violation (`lat.md/tests/unit-engine.md:1915`, 321 chars) is guardrailed and recorded in F-10.

## F-09 — Info (validation blocker) — aggregate check fails at lint

- **Evidence:** `/workspace/.tools/bun run check` exits 1 at its first step: `biome check src tests scripts` → `Checked 1183 files in 3s`, `Found 42 errors`, `Found 295 warnings`, `Found 1 info`, `error: script "lint" exited with code 1`. 14 visible `lint/suspicious/noShadow` diagnostics; remaining errors are formatter diffs containing CRLF (`␍`) artifacts. Full capture in [step-6-validation.md](step-6-validation.md).
- **Effect:** `file-size`, `function-size`, `types`, `arch`, `catalog`, `api:check`, and `test` never run, so there is no downstream evidence for the proposed documentation changes. This is pre-existing and independent of backlinks.
- **Fix:** no documentation change. Routed to the owner of lint/format hygiene; re-run `bun run check` after that baseline is green to confirm documentation-only edits do not regress later gates.

## F-10 — Info (out of scope) — test-spec and test-doc backlink errors

- **Evidence:** `lat check` reports dangling `@lat:` backlinks in `tests/unit/engine/w6-livestock-environment.test.ts:41`, `tests/unit/engine/wave-i-certifications-programs.test.ts:46,257,444`, and `tests/unit/tools/p0-land-integrity.test.ts:106`, plus the 321-character leading paragraph at `lat.md/tests/unit-engine.md:1915`.
- **Effect:** these keep `lat check` red after all in-scope fixes (6 errors would remain).
- **Fix (recorded, not applied):** create the missing spec sections under `lat.md/tests/unit-engine.md` / `lat.md/tests/unit-tools.md` or repoint each `@lat:` comment to an existing spec; shorten the `P0 contract integrity` paragraph. This prompt explicitly forbids editing `lat.md/tests/**` and tests, so these belong to the test-spec alignment workstream, not this one.

---

## Recommended fix order

1. **F-01, F-05** — repoint the six broken symbols and remove the dangling repo link; this clears 7 of the 8 in-scope `lat check` errors with pure link edits.
2. **F-03** — add the four missing anchor backlinks; this restores bidirectional navigation for the run-lifecycle entry points.
3. **F-02, F-04, F-06** — add backlinks and narrow links for the 24 zero-backlink modules and 21 bare-named symbols, then narrow the listed whole-file links.
4. **F-07, F-08** — add navigation reachability and shorten the overlong paragraph.
5. Re-run `lat check` (target: 6 remaining out-of-scope errors) and, after the F-09 lint baseline is repaired, `bun run check`.

## Scope compliance

- No repository file outside `code-quality/lat-md-backlink-coverage/` was created, edited, renamed, or deleted. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`, generated instruction files, and all audit-folder paths were left untouched; audit-folder path text is redacted in this deliverable per the guardrail.
- `lat check` and `bun run check` were used only as read-only evidence commands. `lat check` updates its own generated cache under `lat.md/.cache/**`; no cache file was intentionally edited.
- No live model provider was invoked; no seed-dependent behavior was reproduced because this audit changes no runtime code.
