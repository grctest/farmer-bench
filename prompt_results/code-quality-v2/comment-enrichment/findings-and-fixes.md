# Findings and fixes — comment enrichment (v2, analysis only)

Severity-ranked, source-verified findings from a read-only audit of FarmBench's
documentation comments against `CONTRIBUTING.md#Documentation comments`
(lines 34–52) and the prompt `02-comment-purpose-owner-sync.md`.

**Source-verified** means each symbol, its current comment, its implementation and
its `// @lat:` backlink were read in `src/` and `lat.md/` in the current tree.
**No repository file was changed.** Every **Fix** is proposed text for a later,
separate implementation request. No live model provider was invoked. Findings
F-01…F-14 are **in scope** (comment/text proposals); blockers B-01…B-04 are
**out of scope** (environment/tooling/process).

## Summary table

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **High** | `EXPLOIT_BOT_IDS` has a truncated doc fragment (`/** Every exploit bot named by */`) — a dangling sentence that carries zero Purpose/Owner/Sync and passes the coverage script's presence-only check. | `validity/exploits.ts` · 1,2,5 |
| F-02 | **High** | `CANONICAL_VERSION` — the pin embedded in every canonical hash prefix — is commented as generic "Shared … used across" boilerplate; no Sync warning that changing it invalidates all golden hashes. | `core/canonical.ts` · 1,2,4 |
| F-03 | **Medium** | `ID_PREFIXES` (the typed-ID prefix authority) has no own comment; the module JSDoc sits above it. | `core/ids.ts` · 1,2 |
| F-04 | **Medium** | `RNG_STREAMS` / `uniform` — the seed-addressing vocabulary — carry intent but no Owner/Sync about stream names being load-bearing coordinates. | `core/rng.ts` · 1,2,4 |
| F-05 | **Medium** | `createStandardSystems` lacks the sync obligation its sibling `standardSystemNames` explicitly demands. | `engine/systems.ts` · 1,2 |
| F-06 | **Medium** | LOD memory authorities (`LAYER_BYTES`, `DEFAULT_MAX_GRID_MB`, `estimateGridMB`) are restatements with no unit/status Sync despite a `@lat:` backlink. | `engine/spatial/parallel/lod.ts` · 1,2,4 |
| F-07 | **Medium** | Evidence-over-claims authorities `METHODOLOGY_CHECKS` and `runExploitBotSuite` are one-line restatements under `@lat:` links. | `validity/methodology.ts`, `validity/exploits.ts` · 1,2 |
| F-08 | **Medium** | `PROVIDER_TURN_RETENTION` and `firstOrThrow` have partial comments with no Owner/Sync at the cited symbol. | `persistence/run-store.ts`, `core/first.ts` · 1,2 |
| F-09 | **Medium** | Unit/status siblings still thin: the *minimum* bloom temp is described as "band", and payload/hours constants omit derivation and units. | `engine/apiary-quality.ts`, `engine/elevator.ts` · 1,4 |
| F-10 | **Info** | Typos in two comment blocks ("geography .", stacked JSDoc in calendar) — cosmetic drift, no behaviour impact. | `engine/apiary-quality.ts`, `core/calendar.ts` · 5 |
| F-11 | **Low** | Partial helper comments (`withFallbackWarnings`, `recordFallbackWarning`, `resolveLivestockDetail`, `RNGStream`) lack explicit Owner/Sync. | `core/fallback-warnings.ts`, `engine/run-config.ts`, `core/rng.ts` · 1,2 |
| F-12 | **Medium** | The prior audit's Priority-2 triage was never implemented: hundreds of templated restatements remain; no staged policy has been executed. | `src/farmbench/**` · 1,3 |
| F-13 | **Medium** | `check-docs-coverage.ts` is not wired into `bun run check`, defaults to `--min=60`, and cannot detect truncated/boilerplate comments. Coverage is not enforced. | `scripts/check-docs-coverage.ts`, `package.json` · 3,6 |
| F-14 | **Low** | F-02 fix stacked two JSDoc blocks above `DAYS_PER_CROP_YEAR`, orphaning the module description. | `core/calendar.ts` · 5 |

---

## IN-SCOPE FINDINGS (comment/text proposals only)

### F-01 — High — `EXPLOIT_BOT_IDS` comment is a truncated fragment

- **Evidence:** `src/farmbench/validity/exploits.ts:140-143`:
  ```
  140: // @lat: [[design-decisions#Design decisions#Gameability resistance]]
  141: // @lat: [[validity#Validity#Exploits, metamorphic, and counterfactual]]
  142: /** Every exploit bot named by */
  143: export const EXPLOIT_BOT_IDS = [
  ```
  The set has 18 ids (`:144-162`) and `assertExploitBotCoverage` (`:542-556`)
  fails when any id lacks a spec. `lat.md/design-decisions.md:47` cites
  `EXPLOIT_BOT_IDS` as the gameability-resistance inventory.
- **Effect:** a reader at the definition gets a sentence that never finishes; the
  authority for the bot inventory is invisible. It also beats the docs-coverage
  script because it ends in `*/` (F-13).
- **Fix — PROPOSED replacement for `:142` (keep both `@lat:` lines at `:140-141`
  verbatim directly above):**

  ```ts
  /**
   * Full inventory of exploit bots the validity gate must exercise.
   *
   * Purpose: the enumerated coverage contract — assertExploitBotCoverage fails
   * when a published id has no spec, so no bot can silently escape scoring.
   * Owner: validity/exploits.ts. Sync: keep in lockstep with EXPLOIT_BOT_SPECS
   * and the metamorphic/antagonistic plans; ids are agent-visible evidence labels.
   */
  ```

### F-02 — High — `CANONICAL_VERSION` restatement hides a hash-format pin

- **Evidence:** `src/farmbench/core/canonical.ts:7-8`:
  `/** Shared canonical version constant used across canonical calculations. */`
  above `export const CANONICAL_VERSION = 1;`. The implementation interpolates it
  at `:41`: `` `farmbench-canonical-json-v${CANONICAL_VERSION}\0${canonicalStringify(value)}` ``.
  `lat.md/core-primitives.md:41` says this constant "pins the serialization format".
- **Effect:** a maintainer can bump or remove it without any local warning that
  every committed hash, replay digest and evidence artifact is invalidated — a
  comparability break of the highest order.
- **Fix — PROPOSED replacement for `:7`:**

  ```ts
  /**
   * Serialization-format version embedded in every canonical hash prefix.
   *
   * Purpose: namespaces digests so a format change cannot be mistaken for a
   * state change; canonicalHash prefixes `farmbench-canonical-json-vN\0`.
   * Owner: core/canonical.ts. Sync: bump only with a golden-hash review — every
   * committed hash, replay digest and evidence artifact is invalidated.
   */
  ```

### F-03 — Medium — `ID_PREFIXES` has no symbol-level comment

- **Evidence:** `src/farmbench/core/ids.ts:1-3`: `@lat:` at `:1`, module JSDoc
  "Creates, parses, and brands the stable run-local identifiers …" at `:2`,
  then `export const ID_PREFIXES = { field:'F', … }` at `:3-16` with no own
  comment. `core/parseId`/`createId` (`:72+`) consume the table;
  `lat.md/core-primitives.md:11` names it the prefix authority.
- **Fix — PROPOSED insert between `:2` and `:3` (a comment addition above an
  existing declaration; keep `:1` `@lat:` untouched):**

  ```ts
  /**
   * Entity-kind -> stable string prefix for every branded run-local id.
   *
   * Purpose: createId/parseId use this single table so an id self-describes its
   * entity type and back-parses without a side registry. Owner: core/ids.ts.
   * Sync: prefixes are part of persisted ids and notice keys — never rename a
   * prefix in place; add a migration and keep BrandedId/FarmBenchIdTypes aligned.
   */
  ```

### F-04 — Medium — RNG stream vocabulary lacks Owner/Sync

- **Evidence:** `src/farmbench/core/rng.ts:4-7`: two `@lat:` links then
  `/** Canonical RNG stream names isolating stochastic domains for replay stability. */`
  above `RNG_STREAMS` (`:7-87`, ~80 names). `uniform` at `:96` is
  `/** Generates a stateless uniform draw addressed by seed, stream, day, phase, and index. */`.
  `lat.md/design-decisions.md:11` calls `RNG_STREAMS` the isolation mechanism and
  `uniform` the seed/stream/day/phase/index draw.
- **Effect:** stream names and their stability are replay addresses; a thin
  comment permits a rename/reorder that silently changes every draw.
- **Fix — PROPOSED (keep both `@lat:` lines at `:4-5`):**

  ```ts
  // rng.ts:6 — RNG_STREAMS
  /**
   * Canonical stream names that partition stochastic domains for replay.
   *
   * Purpose: each name addresses one independent draw coordinate in `uniform`,
   * so adding/renaming a domain cannot perturb any other domain's sequence.
   * Owner: core/rng.ts. Sync: names are hash/persistence addresses — append a new
   * stream, never rename or reorder an existing one, or golden replays diverge.
   */

  // rng.ts:96 — uniform
  /**
   * Stateless uniform draw addressed by seed, stream, day, phase and index.
   *
   * Purpose: the single draw primitive every stochastic system calls, so the
   * coordinate tuple is the replay identity of that draw. Owner: core/rng.ts.
   * Sync: `stream` must be a member of RNG_STREAMS; changing the tuple or hash
   * changes every seeded result. Reuses a bounded prefix cache (:95 backlink).
   */
  ```

### F-05 — Medium — `createStandardSystems` missing its sync counterpart

- **Evidence:** `src/farmbench/engine/systems.ts:126-136` `standardSystemNames`
  carries `@lat:` links and a comment that states: "Keep the conditionals below
  in sync with createStandardSystems …". At `:156`,
  `/** Builds the standard system set used by tool-driven and scripted runs. */`
  sits above `createStandardSystems` with no reciprocal warning, even though
  `engine/tick.ts:113-127` `assertSameSystemSet` compares the two.
- **Fix — PROPOSED replacement for `:156`:**

  ```ts
  /**
   * Builds the ordered tick system instances for standard and scripted runs.
   *
   * Purpose: the runtime counterpart of standardSystemNames; runTick checks the
   * built names against that contract so physics cannot drift between run modes.
   * Owner: engine/systems.ts. Sync: every conditional here must have a matching
   * conditional in standardSystemNames; never reorder or subset the assembly.
   */
  ```

### F-06 — Medium — LOD memory authorities are restatements

- **Evidence:** `src/farmbench/engine/spatial/parallel/lod.ts`:
  - `:30-31` `/** Shared layer bytes constant used across lod calculations. */`
    above `LAYER_BYTES = 4`;
  - `:32` `@lat: [[spatial-internals#Spatial internals#Level of detail]]`;
  - `:33-34` `/** Shared default max grid mb constant used across lod calculations. */`
    above `DEFAULT_MAX_GRID_MB = 256`;
  - `:36` `@lat: [[design-decisions#Design decisions#Resource discipline]]`;
  - `:37-38` `/** Estimates grid memory for \`cells × layers\` Float32 rasters. */`
    above `estimateGridMB`, which returns `(cells*layers*LAYER_BYTES)/1_048_576`
    at `:43`. Module header `:1-9` states the escalation rule and "ALWAYS emit a
    briefing warning (never silent)". `lat.md/design-decisions.md:53` cites
    `estimateGridMB` as the grid-memory cap.
- **Fix — PROPOSED:**

  ```ts
  // lod.ts:30
  /** Bytes per Float32 cell in a grid raster layer (4). Owner: core/../lod.ts.
   * Sync: feeds estimateGridMB and the cells×layers×4B > maxGridMB escalation;
   * change only with the raster representation. */

  // lod.ts:33 (keep @lat at :32)
  /** Default cap on estimated grid memory, in MiB (256). Owner: engine/.../lod.ts.
   * Sync: MiB not MB in the guard maths; keep in step with the escalation rule
   * and the briefing warning — a downgrade must never be silent. */

  // lod.ts:37 (keep @lat at :36)
  /**
   * Estimates grid memory for a cells×layers Float32 raster, in MiB.
   *
   * Purpose: the input to the LOD escalation decision that keeps grid runs within
   * the memory cap. Owner: engine/spatial/parallel/lod.ts. Sync: cells are
   * non-negative integers, layers multiply, bytes/layer = LAYER_BYTES (4), and
   * the result is compared against maxGridMB (default DEFAULT_MAX_GRID_MB).
   */
  ```

### F-07 — Medium — evidence authorities are one-line restatements

- **Evidence:** `src/farmbench/validity/methodology.ts:105-108`:
  `@lat:` links to `design-decisions#Evidence over claims` and
  `validity-evidence#Coverage and methodology`, then
  `/** Methodology formulas with plan references and executable checks. */`
  above `METHODOLOGY_CHECKS`. `src/farmbench/validity/exploits.ts:359-361`:
  `@lat:` to Evidence over claims, then
  `/** Runs every exploit bot over deterministic defaults or supplied probes. */`
  above `runExploitBotSuite`. `lat.md/design-decisions.md:41,47` cite both.
- **Fix — PROPOSED:**

  ```ts
  // methodology.ts:107 (keep @lat at :105-106)
  /**
   * Executable forms of the plan's methodology formulas, each with a planRef.
   *
   * Purpose: turns publication claims into checks with pass/detail evidence, so
   * prose cannot be published without executable backing. Owner:
   * validity/methodology.ts. Sync: ids and planRef strings must stay unique and
   * aligned with runMethodologyChecks output and validity evidence consumers.
   */

  // exploits.ts:360 (keep @lat at :359)
  /**
   * Runs every registered exploit bot and returns results plus violations.
   *
   * Purpose: proves simple strategies cannot beat scoring, so a scoring change
   * that opens a free win fails the attempt. Owner: validity/exploits.ts.
   * Sync: must cover every EXPLOIT_BOT_IDS entry and use deterministic defaults
   * (--seed 1) unless probes are supplied; violations feed validity gates.
   */
  ```

### F-08 — Medium — partial comments on cited symbols

- **Evidence:** `src/farmbench/persistence/run-store.ts:105-106`
  `/** Maximum provider-turn rows retained per run (oldest are dropped first). */`
  above `PROVIDER_TURN_RETENTION = 5_000`; the drop is implemented at `:667-705`.
  `lat.md/design-decisions.md:53` cites it as the bounded provider evidence.
  `src/farmbench/core/first.ts:1-6` module doc carries Purpose/Owner, but the
  symbol comment at `:14` is `/** Returns the first element or throws a RangeError naming the hole. */`
  for `firstOrThrow`.
- **Fix — PROPOSED (append Owner/Sync; keep `@lat:` at `first.ts:13` and
  `run-store.ts:108-109` untouched):**

  ```ts
  // run-store.ts:105
  /** Maximum provider-turn rows retained per run (oldest dropped first).
   * Owner: persistence/run-store.ts. Sync: row-count unit (not bytes or turns);
   * the pruning SQL at pruneProviderTurns uses RETENTION-1, so any change alters
   * retained evidence and audit completeness. */

  // first.ts:14
  /** Returns the first element or throws a RangeError naming the hole.
   * Owner: core/first.ts. Sync: callers rely on the named label in the error;
   * keep empty-array behavior distinct from `first` above. */
  ```

### F-09 — Medium — unit/status siblings still thin

- **Evidence:** `src/farmbench/engine/apiary-quality.ts:23`
  `/** Calibrated bloom foraging temperature band (C). */` above
  `FORAGE_MIN_BLOOM_TEMP_C = 12` — it names a *band* but is the lower bound,
  and it has no Owner/Sync to the 38/32 siblings enriched at `:25-37`.
  `src/farmbench/engine/elevator.ts:34-35` `TRUCK_PAYLOAD_LB` is
  "Shared truck payload lb constant used across elevator calculations." despite
  being `TRUCK_PAYLOAD_SHORT_TONS * POUNDS_PER_SHORT_TON` (`:27,:33`).
  `:40-41` `ELEVATOR_OPERATING_HOURS_PER_DAY = 10` is the same boilerplate, while
  `:38-39` `ELEVATOR_UNLOADING_RATE_BU_PER_HOUR = 500` is documented as a
  provisional 5,000 bu/day ÷ 10 h result.
- **Fix — PROPOSED (values unchanged):**

  ```ts
  // apiary-quality.ts:23
  /** Lower end of the calibrated bloom-foraging temperature band (12 C).
   * Owner: engine/apiary-quality.ts. Sync: keep below FORAGE_MAX_BLOOM_TEMP_C
   * (38 C) and FORAGE_OPTIMAL_MAX_TEMP_C (32 C); bee forage consumes all three. */

  // elevator.ts:34
  /** Truck + trailer payload in pounds (25 short tons × 2,000 lb = 50,000 lb).
   * Owner: engine/elevator.ts. Sync: published; derives from
   * TRUCK_PAYLOAD_SHORT_TONS and POUNDS_PER_SHORT_TON — do not confuse with the
   * 56/60 lb per-bushel test weights. */

  // elevator.ts:40
  /** Elevator receiving hours per day (10, unit hours/day).
   * Owner: engine/elevator.ts. Sync: ELEVATOR_UNLOADING_RATE_BU_PER_HOUR assumes
   * a 5,000 bu/day shift over this window; keep the two consistent. */
  ```

### F-10 — Info — cosmetic comment typos / drift

- **Evidence:** `src/farmbench/engine/apiary-quality.ts:2` module header reads
  "Apiary quality, economics and geography ." (stray space before the period).
  `src/farmbench/core/calendar.ts:2` module JSDoc is followed by another JSDoc at
  `:3-11`; see F-14.
- **Fix — PROPOSED:** change "geography ." → "geography." at
  `apiary-quality.ts:2`; no other content change. F-14 covers the calendar case.

### F-11 — Low — partial helper comments lack Owner/Sync

- **Evidence:** `src/farmbench/core/fallback-warnings.ts:13-15` two `@lat:` links
  then `/** Runs a callback with a warning sink scoped to the current async context. */`
  above `withFallbackWarnings`; `:23`
  `/** Records a recoverable fallback; no-op outside a scoped run. */` above
  `recordFallbackWarning`. `src/farmbench/engine/run-config.ts:155-156` `@lat:`
  then `/** Resolves livestock fidelity with legacy-identical default (\`herd\`). */`
  above `resolveLivestockDetail`, whose standard-ruleset guard is at `:167-171`.
  `src/farmbench/core/rng.ts:89` `/** Union of canonical RNG stream names used to
  address isolated random draws. */` above `RNGStream`.
- **Fix — PROPOSED (append short Owner/Sync; keep all `@lat:` lines):**

  ```ts
  // fallback-warnings.ts:15
  /** Runs a callback with a warning sink scoped to the current async context.
   * Owner: core/fallback-warnings.ts. Sync: warnings travel into attempt manifests;
   * no-op outside the scope, so degraded physics must be recorded inside the run. */
  // fallback-warnings.ts:23
  /** Records a recoverable fallback; no-op outside a scoped run.
   * Owner: core/fallback-warnings.ts. Sync: codes surfaced in manifests; never use
   * this for a domain rejection (use typed errors). */
  // run-config.ts:156
  /** Resolves livestock fidelity with legacy-identical default (`herd`).
   * Owner: engine/run-config.ts. Sync: standard rejects non-herd detail (:167-171);
   * keep in step with VALID_LIVESTOCK and --livestock-detail. */
  // rng.ts:89
  /** Union of the canonical RNG stream names used as draw addresses.
   * Owner: core/rng.ts. Sync: exactly the members of RNG_STREAMS; a rename changes
   * seeded results. */
  ```

### F-12 — Medium — Priority-2 triage never implemented

- **Evidence:** shell scans of the current tree (partially truncated by EIO — see
  B-01) still found ~127 `/** Named … used across`, ~237 `/** Shared … used
  across`, ~559 `/** Structured … exchanged between` comments. The prior audit
  measured ~1,676 templated restatements of ~18,095 comment lines and explicitly
  deferred them to "Priority 2". No evidence of a bulk or staged enrichment
  exists in the current source.
- **Effect:** most constants remain unexplained at the point of definition;
  conversely, mass-editing all of them would flood the diff with low-value churn.
- **Fix — PROPOSED staged policy (documentation only):**
  1. **Done:** the nine section-4 symbols and F-08 unit constants (verified).
  2. **Next:** exported constants whose value is a rule, rate, unit, calibrated
     band or frozen order — enrich with at least Sync unit/status using enriched
     siblings as templates (retain the value verbatim).
  3. **Skip:** self-describing type aliases/interfaces
     ("Structured X exchanged between Y callers") when the `@lat:` link already
     carries the domain; filler reduces signal.
  4. **Always:** never delete a comment; keep `@lat:` adjacency; never add
     control-flow-restating comments (spec §5).
  5. **Gate:** implement F-13 so new boilerplate is flagged at review time.
  6. This audit enriches nothing itself — all fixes are proposals.

### F-13 — Medium — coverage/quality check not wired into `check`

- **Evidence:** `scripts/check-docs-coverage.ts` (read in full) scans
  `src/farmbench/**/*.ts` for `export (async) (function|const|interface|type|
  class|enum|abstract class)` and defines `hasDocComment()` as "doc comment closes
  immediately above the export line" — a *presence* check only. Its default is
  `--min=60`. `package.json#scripts.check` does not invoke it; `package.json` has
  only `docs` (typedoc) and `docs:tools`. The truncated comment in F-01 ends in
  `*/` and would pass.
- **Effect:** the "~100% coverage" claim in CONTRIBUTING.md:36 and the "preserve
  coverage" / "validation" scenarios have no automated enforcement, and comment
  *quality* is not checked at all.
- **Fix — PROPOSED (requires separate authorization; touches scripts/config, not
  comment-only):** add a `docs-coverage` script invoking
  `check-docs-coverage.ts --min=95`, insert it into `scripts.check` before `test`,
  and extend the checker to reject dangling fragments and new
  `Shared|Named|Structured … used across|exchanged between` restatements. See
  [step-3-preserve-coverage.md](step-3-preserve-coverage.md). No file changed.

### F-14 — Low — F-02 fix stacked two JSDoc blocks in `calendar.ts`

- **Evidence:** `src/farmbench/core/calendar.ts:1-12`: `:1` `@lat:`, `:2`
  `/** Provides the fixed crop-year calendar and date, season, weekday, and daylight conversions. */`,
  `:3-11` the enriched `DAYS_PER_CROP_YEAR` JSDoc, `:12` the declaration.
  TypeScript binds the last block to `DAYS_PER_CROP_YEAR`; the `:2` module
  description is detached. The prior audit's own F-07 note warned "do not add a
  second JSDoc block before the same declaration".
- **Fix — PROPOSED:** fold the `:2` sentence into the `:3-11` block, e.g. make its
  first line `* Provides the fixed crop-year calendar and conversions. Frozen
  crop-year length in days (365, no leap day).` and delete only the redundant
  standalone `:2` line. The `@lat:` at `:1` and all Purpose/Owner/Sync text stay.
  (Text-only; not applied.)

---

## OUT-OF-SCOPE BLOCKERS (not comment defects; environment/tooling/process)

### B-01 — Environment EIO errors prevent validation

- **Evidence (actual output):**
  - `bun run lint` → `internalError/io … Input/output error (os error 5)` for
    `scripts`, `tests`, `src/farmbench`, `biome.json`; exit 1.
  - `bun run types` → 16 × `TS6053 File '…' not found` for existing but
    unreadable files (e.g. `src/farmbench/cli/commands/verify-run.ts`,
    `src/farmbench/engine/calibration-registry.ts`); exit 2.
  - `bun run check` → `/workspace/farmer-bench/node_modules/.bin/biome: Input/output
    error`; exit 126.
  - `bun scripts/check-docs-coverage.ts` → `EIO: i/o error, open
    'src/farmbench/tools/registry'`; exit 1.
  - Direct `ls`/`wc`/`sed`/`grep` on individual files intermittently fails with
    EIO; the `read` tool succeeded on every file requested.
- **Drift since prior audit:** CRLF is fixed (all five core files are LF now);
  the prior F-10 blocker is resolved, replaced by this environmental one.
- **Action:** repair the filesystem/tooling, then re-run the gates. Not a comment
  change; no repository state was modified to make a check pass.

### B-02 — Lat tooling unavailable

- **Evidence:** MCP `lat_check` → "Check failed"; `lat_locate` and `lat_search`
  return empty results even for known sections; no `lat` CLI on PATH and no
  `node_modules/.bin/lat`.
- **Mitigation used:** direct heading grep resolved all section-4 backlink
  targets (see [step-5-backlinks-intact.md](step-5-backlinks-intact.md)).
- **Action:** re-run `lat check` in a working Lat environment after implementation.

### B-03 — `git status` dubious ownership

- **Evidence:** `git status --porcelain` → `fatal: detected dubious ownership in
  repository at '/workspace/farmer-bench'`.
- **Action:** no git config was changed (per instructions). A verifier with
  repository ownership can confirm no source file was modified. Note this folder
  (`code-quality-v2/comment-enrichment/`) is the only place written.

### B-04 — Section 4 / prompt references that do not affect comments

- The prompt cites `lat.md/invariants.md` (exists) and doc-only design intent;
  no drift found. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**`
  were not read, per the prompt. No live model provider was used; no golden
  hashes, calibrated catalog values or source behaviour were touched.

---

## Recommended fix order

1. **F-01, F-02** — repair the truncated exploit-bot comment and the hash-format
   pin comment (highest information loss / comparability risk).
2. **F-03…F-08** — enrich the design-doc-cited authorities (ids, rng, systems,
   lod, methodology, exploits, retention, first).
3. **F-09, F-10, F-11, F-14** — unit/status siblings, typos and partial helpers.
4. **F-12** — execute the staged triage on Priority-2 rule/rate/unit constants.
5. **F-13** — wire and strengthen the coverage check (separate tooling request).
6. After B-01/B-02 are resolved, re-run lint, types, `lat check`, docs-coverage
   and `bun run check`.

## Analysis-only attestation

No repository file outside `code-quality-v2/comment-enrichment/` was created,
edited, renamed or deleted. All quoted source lines, values and line numbers were
read from the working tree; all proposed comments above are text only.
