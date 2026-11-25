# Findings and fixes — public API surface hygiene (v2)

Severity-ranked findings from a **read-only, source-verified** re-audit of the curated public API surface. Every authoritative barrel, the committed manifest and its generator, the `api:barrels` gate, the tool-envelope cluster, version/settings/logging exports, and the focus `lat.md/` docs were opened in the current tree. Findings from the earlier `code-quality/public-api-surface-hygiene/` audit were used only as a cross-check; conclusions here were re-derived with fresh reads.

**No repository file was changed.** Every "fix" below is a **text-only proposal** (file, symbol, concrete before/after, evidence) for a later implementation request. Command-based validation was intentionally skipped per operator instruction (see [`06-validation.md`](06-validation.md)).

## Summary table

| ID | Severity | Scope | Finding |
|---|---|---|---|
| R-01 | **Low** | in scope | `public/*.ts` barrels are labelled "Generated" but no barrel generator exists; only a read-only consistency gate is committed |
| R-02 | **Low** | in scope | Manifest pins runtime values only; the ~243 exported engine types (and all other types) are untracked by the fingerprint — now documented as intentional |
| R-03 | **Low** | in scope | `src/farmbench/README.md:11` misstates `public-engine.ts` as "consumed by `index.ts`"; root actually consumes `public/engine.ts` |
| R-04 | **Info** | in scope | `engine-markets.ts:73` publishes a second `storageDecayBu` under alias `storageLogisticsDecayBu` with no clarifying comment (prior sub-fix not applied) |
| R-05 | **Info** | in scope | `public/ops.ts` convenience aggregate is documented but unimported and unchecked by `api:barrels` |
| V-01 | **Info (verified)** | in scope | Prior Critical/High/Medium findings are fixed; manifest = barrels (1007 exports); envelope/versions/settings intact — no fix required |
| O-01 | **Blocker** | out of scope | Command-based validation intentionally skipped; no `api:check`/`check`/`lat check` output attached |
| O-02 | **Blocker** | out of scope | Pre-existing `lat check` errors in unrelated docs/tests; read-only audit forbids fixing |
| O-03 | **Blocker** | out of scope | Prior `bun run check` environment failure (git dubious ownership at `check-file-length.ts:21`) |

**No Critical, High, or Medium in-scope defect remains.** The prior pass's consumer-breaking gap (seven missing livestock helpers) and the reciprocal engine-entry-point drift (advisories) are verified fixed.

---

## V-01 — Info (verified) — prior defects fixed; surface consistent (no action)

- **Evidence (fresh reads):**
  - Seven livestock stress helpers from `public/engine-livestock.ts:7-17` are present in `public/engine.ts:337,373,538,553,554,557,855` and in `api-manifest.json:23,80,350,548,549,552,928`. `public-engine.ts:5` aggregates the facet.
  - Advisories `advisorAdvice`/`standingRating` now flow `engine/advisories.ts` → `engine-core.ts:3-8` → `public-engine.ts:3` → `engine.ts:9,222,223,274,846` (types at `:9,222,223`, values at `:274,846`). Grep confirms `engine.ts` has no direct `../engine/advisories.ts` import.
  - `scripts/check-api-barrels.ts` exists (`:1-53`), is documented at `lat.md/scripts-and-tooling.md:31`, and is wired into `package.json:15` (`api:barrels`) and `:49`.
  - Manifest is 1007 exports (`api-manifest.json:4-1010`), fingerprint `bd1cfa…` (`:1012`); `lat.md/code-quality-improvements.md:33-34` records the same.
  - Discriminated envelope intact (`dispatcher.ts:321-352`), published via `ops-runner.ts:51-63`, predicates in manifest `:582,593`.
  - Version constants (`version.ts:4-8` → `ops-config.ts:9` → `index.ts:8` → manifest `:55,163,194`), `loadSettings`/`createLogger` reachable (`ops-config.ts:8`, `config.ts:8`).
  - No internal-module leak: Grep over `public/*.ts` for `internal|seam|dispatcher-transcript|phase-controller|session-snapshot|transcript` returned nothing.
- **Effect:** the curated surface is stable and consistent with the manifest. No change required. Full static comparison: [`01b-barrel-to-manifest-comparison.md`](01b-barrel-to-manifest-comparison.md).

---

## R-01 — Low — "Generated" barrels have no generator; only a consistency gate exists

- **Evidence:** every `src/farmbench/public/*.ts` file opens with a "Generated … facet" header (e.g. `engine.ts:2`, `engine-core.ts:2`, `engine-finance.ts:2`, `ops-config.ts:2`, `config.ts:2`). A Grep of `scripts/*.ts` for barrel generation found only `scripts/check-api-barrels.ts` (read-only gate, `:1-53`) and `scripts/generate-api-manifest.ts` (writes only `api-manifest.json`, `:44`). `lat.md/scripts-and-tooling.md:29-31` mentions only the manifest generator and the barrel gate — no barrel generator. `check-api-barrels.ts:34-49` checks only engine-entry equality and ops-subset, so a value added to a facet but omitted from `engine.ts` would be caught, but a *misplaced* or *hand-edited* explicit list has no single source of truth.
- **Effect:** "Generated" gives false confidence; curation is manual and the explicit value/type lists (e.g. `engine.ts:3-919`) can drift in ways the gate does not cover (e.g. a wrong grouping that still keeps the two engine sets equal). This is the residual half of prior F-03 (the consistency gate was added; the generator/label fix was not).
- **Fix (proposed, text only):** choose one and document it in `lat.md/scripts-and-tooling.md#Calibration and release`:
  - **(a)** Commit a `scripts/generate-barrels.ts` that derives each `public/*.ts` value/type list from a single export registry and writes the "Generated" headers truthfully; or
  - **(b)** keep the lists hand-maintained and replace the misleading header, e.g.
    ```ts
    // before (public/engine.ts:2)
    /** Generated public API facet: engine. */
    // after
    /** Hand-maintained public API facet: engine; keep value list in sync with ../public-engine.ts (guarded by api:barrels). */
    ```
  Do **not** remove exports; this is a label/automation change only.

---

## R-02 — Low — manifest pins runtime names only; exported types are untracked (documented as intentional)

- **Evidence:** `scripts/generate-api-manifest.ts:18-23` uses `Object.keys(api)` and `canonicalHash(exports)`; `api-manifest.json:3` is a flat string list with `schemaVersion: 1`. Type-only exports are invisible to `Object.keys`: e.g. `public/engine.ts:3-247` is a 243-name `export type { ... }` block, and `ops-runner.ts:3-51`, `providers.ts:5-15,24-31,55-64`, `catalog.ts:5-8,24-33,49-57,66-83,84-92,109-127` add more. `lat.md/public-api.md:11` and `lat.md/code-quality-improvements.md:34` now explicitly state the manifest is runtime-only and types live in TypeDoc (`package.json:29`), so the current wording matches implementation.
- **Effect:** a type-only rename/removal (e.g. `ToolEnvelope`, `FarmBenchSettings`, `FarmState`) changes the public contract without changing the fingerprint, so that class of API change remains invisible in review. This is now a deliberate, documented design, not an accidental gap.
- **Fix (proposed, text only):** either
  - **(a)** keep the current design (already documented) and accept TypeDoc as the type contract — no code change; or
  - **(b)** if stronger pinning is desired, bump `schemaVersion` to 2 in `api-manifest.json:2`, extend `scripts/generate-api-manifest.ts#manifest` to collect exported type names via the TypeScript compiler API alongside `Object.keys`, emit a `types` array, include both in `fingerprint`, and regenerate (`bun run api:manifest`) with a reviewed diff.
  Do not silently change the manifest shape; decide and document.

---

## R-03 — Low — module README misidentifies which barrel `index.ts` consumes

- **Evidence:** `src/farmbench/README.md:11` states "`public-engine.ts` — Re-exports the engine surface of the public API (barrel consumed by `index.ts`)." But `index.ts:4-14` re-exports `./public/engine.ts` (`:7`), never `./public-engine.ts`. `lat.md/api-barrels.md:11` correctly describes `public-engine.ts` as the separate engine-only surface.
- **Effect:** a contributor following the README could edit `public-engine.ts` expecting the root to pick up the change, while the root actually reads `public/engine.ts`; `api:barrels` only detects the drift after the fact. Documentation-only; no runtime breakage.
- **Fix (proposed, text only):**
  ```md
  <!-- before (src/farmbench/README.md:11) -->
  | [public-engine.ts](./public-engine.ts) | Re-exports the engine surface of the public API (barrel consumed by `index.ts`). |
  <!-- after -->
  | [public-engine.ts](./public-engine.ts) | Engine-only public entry point; `index.ts` re-exports `public/engine.ts` instead. `bun run api:barrels` keeps the two in sync. |
  ```
  Optionally add a one-line note that `public/engine.ts` aggregates the seven engine facets. No source export change.

---

## R-04 — Info — duplicate-named export alias lacks clarifying comment

- **Evidence:** `public/engine-markets.ts:23` re-exports `storageDecayBu` from `../engine/drying.ts`; `:73` re-exports `storageDecayBu as storageLogisticsDecayBu` from `../engine/storage-logistics.ts`. Both reach the root via `engine.ts:851-852` and the manifest at `api-manifest.json:924-925`. The prior audit's proposed clarifying comment on `:73` was not applied; the line reads only `storageDecayBu as storageLogisticsDecayBu,`.
- **Effect:** two distinct functions share the bare name `storageDecayBu` across modules; the alias disambiguates callers but the source line does not say so, a readability trap for future curators.
- **Fix (proposed, text only):**
  ```ts
  // before (public/engine-markets.ts:73)
  storageDecayBu as storageLogisticsDecayBu,
  // after
  /** Alias of engine/storage-logistics.ts#storageDecayBu (distinct from drying.ts's storageDecayBu at :23). */
  storageDecayBu as storageLogisticsDecayBu,
  ```
  Do **not** remove either export — both are supported manifest names.

---

## R-05 — Info — documented `ops.ts` aggregate is unimported and unchecked by `api:barrels`

- **Evidence:** `public/ops.ts:3` re-exports `../ops-surface.ts`; `lat.md/api-barrels.md:29` calls it a convenience aggregate not re-exported by `index.ts`. Grep for `public/ops|ops-surface` found no importer of `ops.ts`. `scripts/check-api-barrels.ts:9-12` imports `ops-surface.ts` and `index.ts`, not `ops.ts`, so its subset check (`:31,43-47`) does not cover the aggregate.
- **Effect:** `ops.ts` is a supported-but-dormant path; if it drifts from `ops-surface.ts` nothing fails. No runtime breakage today (it is a single `export *`).
- **Fix (proposed, text only):** if `ops.ts` is to remain a supported entry point, extend `scripts/check-api-barrels.ts` to import `public/ops.ts` and assert `Object.keys(ops.ts)` equals `Object.keys(ops-surface.ts)`; otherwise document it explicitly as deprecated-but-retained. Do not delete it as "unused" without a deliberate, documented surface change (prompt §5).

---

## Out-of-scope blockers (not fixed, not fixable in this read-only pass)

- **O-01 — Blocker — command validation intentionally skipped.** Per the operator's hard resource rule, no `bun run api:check`, `api:barrels`, `unused-exports`, `orphans`, `check`, generator, benchmark, or `lat check` was executed, so no command output is attached as evidence. Manifest consistency is a static conclusion only (step 1b). This does not affect the correctness of the read-only findings but means the surface has not been command-confirmed in this pass.
- **O-02 — Blocker — pre-existing `lat check` errors.** The prior audit recorded 14 unrelated errors (`lat.md/agent-readiness.md:49,63`, `machinery-labor.md:29`, `tool-domains.md:47`, `weather.md:29`, missing test sections in `tests/unit/**`, and long paragraphs). Not re-run or edited here; none is in the four API focus docs. A separate `lat-md` follow-up is required.
- **O-03 — Blocker — environment failure in `bun run check`.** Prior pass failed at `file-size` on git "dubious ownership" (`scripts/check-file-length.ts:21`) — an environment issue, not an API defect. Not re-attempted.

## Recommended order for the implementation follow-up

1. **R-03, R-04** — trivial documentation/comment corrections; no export changes.
2. **R-01** — decide generator vs. correct the "Generated" label; document the choice.
3. **R-05** — extend `api:barrels` to cover `ops.ts` if it stays supported.
4. **R-02** — decide runtime-only (current, documented) vs. schema-v2 type pinning.
5. **O-01/O-02/O-03** — run command validation and repair unrelated docs in a separate, authorized pass. V-01 needs no work.

No source, test, config, generated file, `lat.md/`, `README.md`, or `CONTRIBUTING.md` was modified in producing this report.
