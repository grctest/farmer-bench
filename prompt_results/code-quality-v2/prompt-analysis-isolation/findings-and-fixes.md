# Findings and fixes — prompt-analysis isolation (v2, analysis only)

Severity-ranked, source-verified findings from a **read-only** audit of the
boundary between FarmBench and its prompt-driven analysis scaffolding. Every
claim was re-derived from the current files and lines with the Read/Grep/Glob
tools; the prior audit was used only as a light cross-check. Every **Fix** is a
**proposed text-only change** for a later, explicitly authorized implementation
pass — no source, test, config, `lat.md/`, generated, prompt or audit-output file
was edited. Command-based validation and the live final grep were intentionally
skipped per operator instruction (see [step-6-validation.md](step-6-validation.md)).

No **Critical** findings. Severity: **High** = a shipped gate/production surface
depends on audit scaffolding; **Medium** = concrete audit path in docs/tests;
**Low** = config/out-of-explicit-scope coupling; **Info** = keep or verified clean.

## Summary table — in-scope findings

| ID | Severity | Finding | Evidence (file:line) | Step |
|---|---|---|---|---|
| F-01 | **High** | The prior remediation of the file-size gate *introduced* seven audit output folder literals into a shipped verification script; the script itself now describes audit artifacts. | `scripts/check-file-length.ts:22,24-30,50-52`; clean baseline at `scripts/file-size-baseline.json:2-24` | 3, 5, 6 |
| F-02 | **Medium** | A domain doc links directly into an audit output file — missed by the prior audit. | `lat.md/environmental-systems.md:35` | 1, 2, 3 |
| F-03 | **Medium** | Audit-wave/agent-readiness lineage persists in test filenames, docstrings and `describe` blocks; prior fix only partial. | `tests/unit/agent-readiness-*.test.ts`, `tests/unit/engine/wave-i-certifications-programs.test.ts:1,47,258,445`, `lat.md/agent-readiness.md:21` | 1, 2, 3 |
| F-04 | **Medium** | The sanctioned readiness concept doc still hard-codes ~20 audit/prompt folder paths, including a nonexistent `prompts/environmental-prompts/`; the prior fix addressed only one broken link. | `lat.md/agent-readiness.md:3,7,11,13,21,35,39,43,53,55,59,61,65,67,79,81,93,101,107,115` | 2, 3, 6 |
| F-05 | **Medium** | The testing-readiness concept doc links to audit output and prompt-folder READMEs. | `lat.md/testing-readiness.md:5,17` | 2, 3 |
| F-06 | **Low** (out of explicit scope) | `.gitignore` names one audit output folder and is inconsistent with the script's seven-folder skip list. | `.gitignore:18`; `scripts/check-file-length.ts:24-30` | 1, 5 |

## Info findings (keep / verified clean) — no fix proposed

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-07 | **Info — keep** | Historical release notes mention the readiness remediation; immutable history, not runtime coupling. | `CHANGELOG.md:23,25,26` |
| F-08 | **Info — verified clean** | Runtime and generated surfaces contain zero prompt/audit folder references; all `prompt`/`scenario`/`audit`/`readiness` hits are legitimate concepts. | `src/**`, `docs/**`, root `README.md`, `CONTRIBUTING.md`, `package.json`, `biome.json`, `tsconfig.json`, `release-manifest.json` — static searches returned 0 audit-folder matches (step 1/5) |
| F-09 | **Info — prior fixes verified** | Several prior findings are now genuinely fixed in current code. | `scripts/file-size-baseline.json:2-24` (F-01 baseline clean); `lat.md/agent-readiness.md:49` (broken prompt link gone); `lat.md/scheduler.md:69` and `lat.md/crop-operations.md:51` (audit pointers gone); `lat.md/tests/unit-engine.md:3073,3079,3085` (wave-I `@lat:` targets exist) |

---

## F-01 — High — file-size gate reintroduced audit-folder literals

- **Symbol / location:** `AUDIT_OUTPUT_PREFIXES` in
  `scripts/check-file-length.ts:23-31`; its use at `:50-52`; the comment at `:22`.
- **Evidence:** `scripts/check-file-length.ts:22` reads "Prompt/agent audit output
  is generated analysis, not shippable source." Lines 24-30 enumerate
  `'agent-readiness/'`, `'agent-readiness-v2/'`, `'agent-readiness-v3/'`,
  `'agent-sales-readiness/'`, `'agent-environmental-readiness/'`,
  `'agent-extra-readiness/'`, `'testing-readiness/'`. The constant is consumed at
  `:50-52` inside `collectOversized`. By contrast
  `scripts/file-size-baseline.json:2-24` now holds 23 clean `docs/reference/**` /
  `src/**` entries — the two `agent-extra-readiness/.../probe-seed1.*` entries the
  prior audit flagged are gone. The gate is part of `package.json:15` `check`
  via `package.json:16` `file-size`.
- **Effect:** A shipped verification script hard-codes analysis-scaffolding
  folder names and its docstring describes audit output. Removing/regenerating
  audit output leaves dead literals in product tooling — the exact coupling this
  prompt targets. The prior remediation traded a config coupling for a script
  coupling; this is a regression relative to the "zero audit references in
  product paths" goal.
- **Fix (preferred, no behavior change):** delete `scripts/check-file-length.ts:22-31`
  and `:50-52`; keep the `lat.md/` prose skip at `:49` and the file list at
  `:32-38`. Centralize all audit-output exclusions in `.gitignore` (see F-06)
  so `git ls-files … --exclude-standard` at `:34` already filters them.

  **Before** (`:46-52`):
  ```ts
  for (const filePath of fileList) {
    // The knowledge graph is prose, not code: long test specs are legitimate and
    // must not force artificial splits of source modules.
    if (filePath.startsWith('lat.md/')) continue;
    if (AUDIT_OUTPUT_PREFIXES.some((prefix) => filePath.startsWith(prefix))) {
      continue;
    }
  ```
  **After:**
  ```ts
  for (const filePath of fileList) {
    // The knowledge graph is prose, not code: long test specs are legitimate and
    // must not force artificial splits of source modules.
    if (filePath.startsWith('lat.md/')) continue;
  ```
  and delete the `AUDIT_OUTPUT_PREFIXES` declaration block entirely.

  **Alternative (less preferred):** replace the audit prefix list with a positive
  `PRODUCT_ROOTS` allowlist. Caveat: it changes the gate's scan scope and requires
  a deliberate rebaseline (step 3 §3.1).

## F-02 — Medium — domain doc links to audit output file (prior audit missed)

- **Symbol / location:** final sentence of `lat.md/environmental-systems.md:35`.
- **Evidence:** line 35 ends "Readiness audits and their priority order remain in
  `[[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]]`." The rest of the
  paragraph already documents the implemented seams with narrow source-symbol
  links (`[[src/farmbench/engine/weather.ts#dailyWeather]]`,
  `[[src/farmbench/engine/scoring.ts#environmentalQualityBreakdown]]`,
  `[[src/farmbench/runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses]]`).
  The prior audit flagged analogous pointers in `lat.md/scheduler.md:69` and
  `lat.md/crop-operations.md:51` (both now fixed) but missed this one.
- **Effect:** A core domain doc defers to an audit artifact; if audit output is
  removed, the doc dangles. Same class as the prior F-03/F-04.
- **Fix:** delete only the final sentence:

  **Before:** "… with careful-vs-neglect counterfactuals in
  [[src/farmbench/runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses]].
  Readiness audits and their priority order remain in
  [[agent-environmental-readiness/IMPLEMENTATION-PLAN.md]]."

  **After:** "… with careful-vs-neglect counterfactuals in
  [[src/farmbench/runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses]]."

## F-03 — Medium — audit-lineage naming survives in the test suite

- **Symbol / location:** first-line docstrings at
  `tests/unit/agent-readiness-wave-h.test.ts:1`,
  `tests/unit/agent-readiness-wave-c.test.ts:1,11`,
  `tests/unit/agent-readiness-v2-crossfile.test.ts:1`,
  `tests/unit/agent-readiness-crossfile.test.ts:1`,
  `tests/unit/engine/agent-readiness-wave-g.test.ts:1`,
  `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:1`,
  `tests/unit/engine/wave-i-certifications-programs.test.ts:1,47,258,445`,
  `tests/unit/engine/wave-e-agent-readiness.test.ts:1`; 14 `tests/**/*readiness*.ts`
  filenames + 14 `wave-*.ts` filenames; the glob at
  `lat.md/agent-readiness.md:21`.
- **Evidence:** e.g. `tests/unit/agent-readiness-wave-c.test.ts:1` = "Regressions
  for the wave-C agent-readiness fixes (water, scripted sale, regrade,
  postharvest, root units)." and `:11` = `describe('wave-C agent-readiness fixes', …)`;
  `wave-i-certifications-programs.test.ts:1` = "Wave I agent-readiness fixes:
  certifications, programs, ecosystem, upkeep and ancillary income." Partial
  rewinds are visible (`tests/unit/agent-readiness-v2-crew-solo.test.ts:1` now
  says "Regressions for the remaining crew and solo readiness fixes."). The
  prior audit's broken `wave I` `@lat:` sub-issue is fixed: those comments at
  `:46,257,444` now resolve to `lat.md/tests/unit-engine.md:3073,3079,3085`.
- **Effect:** Test names/comments describe the audit process rather than behavior,
  contrary to prompt §4; largest raw count of remaining references, though none
  affects runtime behavior.
- **Fix:** apply the exact docstring/`describe` rewords in step 3 §3.4; change no
  assertion, test body, or valid `@lat:` comment. Rename the 14 audit-named files
  to behavior-based names and then update `lat.md/agent-readiness.md:21`'s
  `tests/unit/agent-readiness-*.test.ts` glob to behavior-based modules. Leave
  domain-predicate `readiness` tests (e.g. `bees.test.ts:717`,
  `livestock-breeding-health.test.ts:677`, `phenology-maturity-sweep.test.ts:425`)
  untouched. **Blocker:** renames need a coordinated reference sweep across other
  audit reports (out of scope).

## F-04 — Medium — readiness concept doc still depends on audit-folder paths

- **Symbol / location:** `lat.md/agent-readiness.md` lines 3, 7, 11, 13, 21, 35,
  39, 43, 53, 55, 59, 61, 65, 67, 79, 81, 93, 101, 107, 115.
- **Evidence:** examples: `:3` "Persona-scoped readiness audits live under
  [[agent-readiness]]"; `:55` "audited in `agent-environmental-readiness/` … the
  old `agent-readiness/environmental-*` path is not used"; `:61`
  "[[sales-prompts/README.md]] … audited into [[agent-sales-readiness]] …
  `agent-sales-readiness/<scenario>/`"; `:67` "[[extra-prompts/README.md]] …
  [[agent-extra-readiness]] … `agent-extra-readiness/<category>/<scenario>/`";
  `:81` "`agent-readiness-v4/<scenario>/` … [[agent-readiness-v4/README.md]]";
  `:115` "`agent-readiness/crops-only-farmer/findings-and-fixes.md`". Notably
  `:53` says "The 55 prompts in `prompts/environmental-prompts/`" — a **nonexistent
  path** (the real folder is top-level `environmental-prompts/`; a Glob for
  `prompts/environmental-prompts/**` returned no files). The prior audit's
  broken link at `:49` was fixed, but these paths remain.
- **Effect:** The doc's statements of implemented state are attributed to audit
  folders; a release that drops the scaffolding dangles the concept doc. This is
  a partial fix, not a clean boundary.
- **Fix:** apply the line-by-line replacements in step 3 §3.3: keep the readiness
  concepts, delete folder-path/index links (e.g. `:13`, `:93`, `:101`, `:107`,
  `:115`), and retarget `:53` to "Fifty-five environmental lenses …". Do **not**
  alter `lat.md/validity-evidence.md:19` or `lat.md/lat.md:62-63` (concept links,
  C-05).

## F-05 — Medium — testing-readiness doc links audit output and prompt folders

- **Symbol / location:** `lat.md/testing-readiness.md:5` and `:17`.
- **Evidence:** `:5` = "The fifteen provider-free, fixed-seed audits in
  [[testing-readiness/README.md]] follow the prompts in
  [[testing_prompts/README.md]] … See [[agent-readiness]] … and
  [[agent-readiness-v2]] …"; `:17` = "Every finding is cross-checked against
  [[agent-readiness-v2/README.md]] …".
- **Effect:** Concrete dependencies on audit-output and prompt-folder READMEs in
  a concept doc; missed by the prior audit.
- **Fix:** replace `:5` with "Fifteen provider-free, fixed-seed failure-path
  audits cover guards and horizons. See [[agent-readiness]] for the readiness
  concept." and `:17`'s trailing clause with "Defects already fixed in the
  current tree are reported as resolved." Exact text in step 3 §3.3.

## F-06 — Low (out of explicit scope) — `.gitignore` audit path / exclusion registry

- **Symbol / location:** `.gitignore:18` = `/agent-readiness`.
- **Evidence:** `.gitignore:18`; contrast with the seven audit prefixes in
  `scripts/check-file-length.ts:24-30`. The ignore covers only the v1 folder,
  so v2–v6/other audit outputs are tracked and must be skipped in the script —
  the root cause of F-01.
- **Effect:** A concrete audit folder name in a root config; not in the prompt's
  enumerated search set (`src/`, `scripts/`, `tests/`, `README.md`, `lat.md/`),
  and it is the mechanism that keeps audit output unshipped — removing it would
  re-track the folder.
- **Fix:** repurpose `.gitignore:18` as the single audit-output exclusion
  registry (full block in step 3 §3.1) as part of F-01; do not ignore the prompt
  folders. If the positive-allowlist alternative is chosen instead, leave
  `.gitignore` as-is and record the residual reference as accepted config.

## F-07 — Info (keep) — historical release notes

- **Evidence:** `CHANGELOG.md:23,25,26` mention `agent-readiness-v2` and
  `tests/unit/agent-readiness-*`.
- **Fix:** **none.** Immutable release history; rewriting it falsifies the record
  and is outside the prompt's production surfaces.

## F-08 — Info (verified clean) — runtime and generated surfaces need no fix

- **Evidence:** static Grep for the full audit-folder alternation over `src/**`,
  `docs/**`, root `README.md`, `CONTRIBUTING.md`, `package.json`, `biome.json`,
  `tsconfig.json`, `release-manifest.json` returned zero audit-folder matches.
  `scenario` (`src/farmbench/runner/scenario-library.ts:1,30,66,463,467,524-577`,
  `src/farmbench/core/rng.ts:20`), provider `prompt`, and verification `audit`
  (`scripts/check-security.ts:42-75`, `scripts/checklist-audit.ts:36,477,500`) are
  legitimate concepts (C-01–C-03).
- **Fix:** **none.**

## F-09 — Info (prior fixes verified) — no action

- **Evidence:** `scripts/file-size-baseline.json:2-24` clean;
  `lat.md/agent-readiness.md:49` broken prompt-folder link gone;
  `lat.md/scheduler.md:69` and `lat.md/crop-operations.md:51` audit pointers gone;
  `lat.md/tests/unit-engine.md:3073,3079,3085` supply the three `wave I` spec
  sections referenced by `@lat:` comments.
- **Fix:** **none** — retained as confirmation that those prior findings closed.

---

## Out-of-scope blockers (not fixable by this analysis pass)

1. **Prompt and audit-output folders themselves** — numerous top-level folders
   (`prompts/`, `sales-prompts/`, `environmental-prompts/`, `extra-prompts/`,
   `testing_prompts/`, `code-quality-prompts/`, and `agent-readiness*/`,
   `agent-sales-readiness*/`, `agent-environmental-readiness/`,
   `agent-extra-readiness/`, `testing-readiness/`) exist and contain the terms by
   design. The prompt forbids deleting or altering them; only product references
   are in scope.
2. **No command validation** — `bun run check`, `bun test`, `lat check` and the
   docs generator were intentionally not run per operator instruction, so no
   pass/fail claim is made; F-01's behavior-preservation argument is static.
3. **Test-file rename citation sweep** — other audit reports cite the old test
   filenames; renaming requires a coordinated sweep of files that this audit is
   not permitted to modify (F-03).
4. **Config decision for exclusions** — fully removing audit names from product
   paths requires centralizing exclusions in `.gitignore` (F-01/F-06); whether
   `.gitignore` counts as a "product path" is a scope decision for the operator.
5. **Immutable history** — `CHANGELOG.md:23,25,26` stays (F-07).
6. **Cross-repo prior audits** — `code-quality/` and `code-quality-v2/` sibling
   reports cite audit/test names; they are audit outputs, not product paths, and
   were not modified.

## Recommended fix order (for a later authorized pass)

1. **F-01 + F-06 together** — delete the audit prefix constant from
   `scripts/check-file-length.ts`, centralize exclusions in `.gitignore`, confirm
   (with a future command run) the gate still reports 23 baselined files.
2. **F-02** — delete the single audit-output sentence in
   `lat.md/environmental-systems.md:35`.
3. **F-04 + F-05** — reword the two readiness concept docs per step 3 §3.3,
   keeping concepts and dropping literal artifact paths (including the
   nonexistent `prompts/environmental-prompts/` at `agent-readiness.md:53`).
4. **F-03** — reword test docstrings/`describe` strings; then rename files and
   update `lat.md/agent-readiness.md:21`; do a coordinated citation sweep.
5. **F-07–F-09** — no isolation edits.
6. Only after implementation: re-run `bun run check`, `bun test`, `lat check`, the
   docs generator and a final production-path grep (all skipped here by operator
   instruction).
