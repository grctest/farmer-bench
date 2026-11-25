# Findings and fixes — lat.md backlink coverage (v2 re-audit)

Severity-ranked findings from an **independent, source-verified, read-only** audit of FarmBench's `lat.md/` backlink contract. Every claim below was re-derived from current files; the earlier `code-quality/lat-md-backlink-coverage/` report was consulted only as a light cross-check. **Every "fix" is a proposal only** — no source, test, config, `lat.md/`, README, plan, deferred doc, generated file, or cache was edited. All deliverables live under `code-quality-v2/lat-md-backlink-coverage/`.

## Summary

| ID | Severity | Scope | Finding |
|---|---|---|---|
| F-01 | **High** | in scope | All four named lifecycle anchors still lack their own `@lat:` backlink (`snapshot`, `orchestrateSeason`, `loadCatalogBundle`, `runProviderDay`). Prior report claimed these fixed; current source disproves it. |
| F-02 | **High** | in scope | 30 zero-`@lat:` source modules are linked into by non-test prose (up from 24 previously); graph is one-way and `lat refs` cannot find owners. |
| F-03 | **High** | in scope | 54 exported symbols named as bare code spans in prose have no `@lat:` backlink; representative set verified with 22-line windows. |
| F-04 | Medium | in scope | 10 whole-file source links name a specific export that should be linked narrowly; plus several bare names beside whole-file links. |
| F-05 | Medium | in scope | `navigation.md` reaches only the 10 standard anchors; none of the 30 documented zero-backlink subsystems is reachable from a task description. |
| F-06 | **High** | **out of scope** | 3 dangling `@lat:` comments in tests point at nonexistent spec sections; keep `lat check` red. |
| F-07 | Info (blocker) | environment | `lat check` cannot complete: filesystem EIO on `lat.md/.cache`; opencode lat tools have no usable index. |
| F-08 | Info (blocker) | environment | `bun run check` stops at `lint` because Biome hits EIO; downstream gates never run. |
| F-09 | Info (blocker) | environment | Git loose objects unreadable (`bad tree object HEAD`), so history could not corroborate prior fixes. |

Resolved since the prior audit (verified, no action proposed): six stale source-symbol links (prior F-01), the dangling repo-path link at `lat.md/agent-readiness.md:49` (prior F-05), and the 489-char overlong leading paragraph at `lat.md/agent-readiness.md:63` (prior F-08). No new broken `src/...#symbol` link was found.

---

## IN-SCOPE FINDINGS

### F-01 — High — four lifecycle anchors lack an own backlink

- **Evidence** (direct source reads):
  - `src/farmbench/engine/facade.ts:331` `export function snapshot(...)` — no `@lat:`; nearest comment `:310` documents `navSnapshot` at `:318`.
  - `src/farmbench/season/orchestration.ts:177` `export async function orchestrateSeason(...)` — JSDoc `:172-176`, no `@lat:`.
  - `src/farmbench/catalog/loader.ts:167` `export async function loadCatalogBundle(...)` — previous code at `:163` is `clearCatalogCache`, no `@lat:`.
  - `src/farmbench/providers/session.ts:325` `export async function runProviderDay(...)` — JSDoc `:320-324`, no `@lat:`.
  - All four are linked from prose: `architecture.md:19` (`snapshot`), `architecture.md:13,19` + `navigation.md:23` (`orchestrateSeason`), `architecture.md:19` + `navigation.md:41` (`loadCatalogBundle`), `navigation.md:35` (`runProviderDay`).
  - The other six section-4 anchors (`createRun`, `endPhase`, `runTick`, `TOOL_REGISTRY`, `invokeTool`, `scoreFarmRun`, `RNG_STREAMS`, `canonicalHash`) all have their own comments — confirming the gap is specific, not systemic.
- **Effect**: these are precisely the entry points `architecture.md` and `navigation.md` tell agents to open first. Doc-side links resolve, but source-side navigation from the declaration is missing; the contract at `lat.md/lat.md:5` is broken at the most important anchors.
- **Fix (text only)** — *add* (do not remove neighbouring comments), immediately above each declaration:
  - `facade.ts` before `:331`:
    ```ts
    // @lat: [[architecture#Architecture#Run lifecycle]]
    // @lat: [[navigation#Navigation guide#Simulation and state]]
    export function snapshot(run: FarmRun): RunSnapshot {
    ```
  - `orchestration.ts` before `:177`:
    ```ts
    // @lat: [[scoring#Scoring and benchmark#Season orchestration]]
    // @lat: [[navigation#Navigation guide#Scoring, seasons, and validity]]
    export async function orchestrateSeason(
    ```
  - `loader.ts` before `:167`:
    ```ts
    // @lat: [[architecture#Architecture#Run lifecycle]]
    // @lat: [[navigation#Navigation guide#Data and configuration]]
    export async function loadCatalogBundle(
    ```
  - `session.ts` before `:325`:
    ```ts
    // @lat: [[navigation#Navigation guide#Persistence and providers]]
    // @lat: [[providers#Providers and model I/O#Provider session]]
    export async function runProviderDay(
    ```
    (Verify the exact `providers` leaf heading before applying; `navigation#...#Persistence and providers` is confirmed to exist.)

### F-02 — High — 30 zero-backlink modules linked into by prose

- **Evidence**: 595 `.ts` files under `src/farmbench/`; 53 have no `@lat:` comment anywhere. Cross-referencing non-test doc links found **30** of them linked into. Top: `calibrated-livestock.ts` (16 links), `calibrated-finance.ts` (14), `calibrated-weather.ts` (12), `infrastructure-assets.ts` (6), `animal-enterprises.ts`/`owner-lifecycle.ts`/`parcel-transfers.ts`/`power-system.ts`/`tools/registry/grid.ts` (5 each). Full list in [step-1-inventory.md](step-1-inventory.md). Probe: `lat_refs("src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND")` → `No references found.` (tool index degraded, but source has no `@lat:` either).
- **Effect**: `lat check` passes these links because targets exist, but `lat refs` and source-side discovery cannot find the owning section. A session reading e.g. `calibrated-finance.ts` sees no pointer to `land-water.md`; the graph is one-way for these modules.
- **Fix (text only)**: add `@lat:` comments adjacent to the linked declarations, pointing to the section that already describes them. Worked examples:
  - `src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND` → `// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]`
  - `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` → `// @lat: [[livestock#Livestock and apiary#Apiary]]`
  - `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` → `// @lat: [[land-water#Land, leases, and water#Farm utilities]]`
  - `src/farmbench/engine/power-system.ts#advancePowerNight` → `// @lat: [[land-water#Land, leases, and water#Farm utilities]]`
  - `src/farmbench/engine/crew-morale.ts#resignationRisk` → `// @lat: [[machinery-labor#Machinery, labor, and stores#Hiring, morale, and comp]]`
  - `src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters` → `// @lat: [[weather#Weather and climate#Climate regimes]]`
  - Repeat for remaining modules using the section containing each prose mention. **No new sections needed.**

### F-03 — High — 54 doc-named exports have no backlink

- **Evidence**: scanner found 54 exports with `hashLink=false backtick=true` and no `@lat:` in a 10-line window; manually re-checked representative rows at 22 lines — still none. E.g.:
  - `engine/safety-system.ts:33 HEAT_STRESS_TEMP_C` (prose `environmental-systems.md:29`)
  - `engine/owner-exposure.ts:137 OWNER_CAPABILITY_TOOLS`, `:149 resolveOwnerExposure` (`community-welfare.md:53`)
  - nine `assert*` validators in `engine/state/invariants-extra.ts` (`:483, :557, :707, :1213, :1253, :1285, :1322, :1380, :1404`) at `invariants.md:17`
  - `engine/infrastructure-assets.ts:298 FAILED_BARN_CAPACITY_LOSS_HEAD`, `:312 failedInfrastructureKinds` (`land-water.md:55`)
  - `engine/machinery.ts:256 fullConditionValueCents` (`machinery-labor.md:11`)
  - `engine/livestock-husbandry.ts:617 drenchEfficacy`, `vaccine-efficacy.ts:5 vaccineEfficacy` (`livestock-systems.md`)
  - `engine/delegation.ts:281 FOREMAN_TASK_ALLOWLIST`, `automation-assets.ts:281 useAutomationAsset` (`scheduler.md`)
  - `tools/tool-codes.ts:629 isKnownToolCode`, `:665 classifyToolError`; `runner/lifecycle-drivers.ts:743 runLifecycleDriver` (`agent-readiness.md:107`)
  - Full 54-row table in [step-2-section-coverage.md](step-2-section-coverage.md).
- **Effect**: described in prose but invisible to symbol-level navigation in either direction; readers must guess filenames.
- **Fix (text only)**: for each row, (a) add `// @lat: [[<existing section>]]` at the declaration, and (b) convert the bare backtick span to `[[src/path.ts#symbol]]`. Concrete before/after for `fullConditionValueCents` is in step 2. No new section required.

### F-04 — Medium — link specificity: whole-file links that name a symbol

- **Evidence** (see [step-3-link-specificity.md](step-3-link-specificity.md) for full output): 160 whole-file `src/...` links vs 2,373 symbol links; 10 lines pair a whole-file link with a backticked export that exists in that file, including `invariants.md:17` (nine `assert*`), `land-water.md:17` (three `leases.ts` symbols), `land-water.md:55` (`failedInfrastructureKinds`, `FAILED_BARN_CAPACITY_LOSS_HEAD`), `agent-readiness.md:17` (`fairPriceCents`), `nutrient-herd-detail.md:29` (`MOVEMENT_RECORD_CAP`), `livestock.md:23` (`ApiaryObservation`), `remediation-state.md:39` (`settlementKind`), `agent-readiness.md:107,109` (`markets.ts`, `inputs.ts`, `water-rights.ts`).
- **Fix (text only)**: apply the exact before→after conversions in step 3. Keep module-level links only where the prose names the module (e.g. barrels, `state-seams.md:37`). All proposed `#symbol` targets were verified to exist.

### F-05 — Medium — navigation does not reach documented subsystems

- **Evidence**: `lat.md/navigation.md` has 7 task sections and 10 source links, all to standard anchors; none of the 30 zero-backlink modules appears. Verified names: `calibrated-finance`, `calibrated-livestock`, `calibrated-weather`, `infrastructure-assets`, `power-system`, `owner-lifecycle`, `parcel-transfers`, `animal-enterprises`, `crew-morale`, `observe-alerts`, `weather-compound-disasters`, `lifecycle-drivers-environmental`, `validity/production-verifiers`, `validity/publish-gate` — all absent.
- **Fix (text only)**: add the five sentences in [step-5-navigation.md](step-5-navigation.md) to the existing `Simulation and state`, `Tools and agent behavior`, `Scoring, seasons, and validity`, `Domain systems`, and `Persistence and providers` sections. All eight `#symbol` targets were re-verified to exist (`AMES_ANCHOR`, `STORY_COUNTY_LAND`, `APIARY_BLOOM_CALENDAR`, `ownerLifecycleOf`, `advanceInfrastructureNight`, `advancePowerNight`, `activeCompoundDisasters`, `namedDeadlines`). No new section needed.

---

## OUT-OF-SCOPE FINDINGS / BLOCKERS

### F-06 — High (out of scope) — dangling `@lat:` comments in tests

- **Evidence** — three comments target spec sections that do not exist:
  - `tests/unit/p0-canonical-persistence.test.ts:41` → `[[unit-core#Core unit tests#canonical state invariants]]` — `grep -i 'canonical state invariants' lat.md/tests/unit-core.md` → no match.
  - `tests/unit/p0-canonical-persistence.test.ts:137` → `[[unit-persistence#Persistence unit tests#P0 persistence invariants]]` — no matching heading in `lat.md/tests/unit-persistence.md`.
  - `tests/unit/validity/release-verifiers.test.ts:79` → `[[unit-validity#Validity unit tests#release verifiers]]` — no matching heading in `lat.md/tests/unit-validity.md`.
- **Effect**: these keep `lat check` red after all in-scope fixes; they are new/different from the prior audit's test findings (which were apparently fixed).
- **Fix (recorded, not applied)**: either create the three spec sections under `lat.md/tests/unit-core.md`, `lat.md/tests/unit-persistence.md`, `lat.md/tests/unit-validity.md` with proper descriptions, or repoint each `@lat:` comment to an existing spec. This prompt explicitly forbids editing tests and `lat.md/tests/**`, so this belongs to the test-spec alignment workstream.

### F-07 — Info (environment blocker) — `lat check` cannot complete

- **Evidence**: `lat_check()` → `Check failed` (no detail); CLI → `Error: EIO ... lstat '/workspace/farmer-bench/lat.md/.cache'`, exit 1 after 8 retries; `lat_search`/`lat_locate`/`lat_refs` return no results. Full output in [step-6-validation.md](step-6-validation.md).
- **Fix**: none in scope. Re-run `lat check` in a stable-filesystem environment with the proposed fixes applied; do not edit `lat.md/.cache/**` to work around this.

### F-08 — Info (environment blocker) — `bun run check` stops at lint

- **Evidence**: `bun run check` → `biome check src tests scripts` → `.bin/biome: Input/output error`, `script "lint" exited with code 126`, `script "check" exited with code 126`; direct Biome → `internalError/io ... Input/output error (os error 5)`, exit 1. Downstream gates never run.
- **Fix**: none in scope. The prior audit's `42 errors / 295 warnings` lint counts were **not** reproduced and must not be assumed current.

### F-09 — Info (environment blocker) — git object store unreadable

- **Evidence**: `git -c safe.directory=/workspace/farmer-bench status --short` → `error: unable to open loose object 0b2e...: Input/output error`, `error: bad tree object HEAD`.
- **Fix**: none. All findings here were verified against current file content, not history.

---

## What is confirmed fixed (no action)

- Six stale symbol links: `weather.md:29`, `machinery-labor.md:29`, `tool-domains.md:47` now point at owning modules (`weather-compound-disasters.ts`, `crew-morale.ts`, `registry-livestock-bees-storage.ts`).
- `lat.md/agent-readiness.md:49` no longer contains the dangling repo-path wiki link.
- `lat.md/agent-readiness.md:63` leading paragraph is 159 chars (was 489).
- No overlong or missing leading paragraph anywhere in current `lat.md/**` by independent scan.
- No genuinely broken `src/...#symbol` link found (14 heuristic candidates all disproved by declaration greps).

## Recommended fix order

1. **F-01** — add the four anchor backlinks; pure additions, highest navigational value.
2. **F-06 (if scope allows)** — resolve the three test-spec dangling refs so `lat check` can be green; otherwise route to test-spec alignment.
3. **F-02, F-03** — add backlinks for the 30 linked-into modules and 54 doc-named symbols.
4. **F-04, F-05** — narrow the listed whole-file links and extend navigation.
5. Re-run `lat check` and `bun run check` in a healthy environment (F-07/F-08 blockers).

## Scope compliance

- No repository file outside `code-quality-v2/lat-md-backlink-coverage/` was created, edited, renamed, or deleted. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`, generated instruction files, and all audit-folder path text were left untouched.
- Read-only checks only. Temporary analysis scripts live in `/tmp/opencode/lat-audit/` (outside the repo). `lat check`'s own cache was never intentionally modified; CLI runs failed before any such write.
- No live model provider invoked; no `--seed` reproduction was required because no runtime behavior was changed.
