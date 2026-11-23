# Findings and fixes — test/spec alignment

Severity-ranked, source-verified findings from a read-only audit of FarmBench's enforced test
specs (`lat.md/tests/**`, `lat.md/testing.md`, `README.md`, `CONTRIBUTING.md`) against every
`// @lat:` reference in `tests/**/*.ts`. "Source-verified" means each heading, description, code
reference and test body cited below was read in the working tree; reconciliation was done with
mechanical heading/ref scans because the `lat` gate is unavailable here (F-03).

**No repository file was changed.** Every **Fix** below is proposed text/detail for a later,
separate implementation request. No live model provider was invoked; no golden fixture,
assertion, seed or config was touched.

## Summary table

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **High** | 5 dangling `@lat:` targets — test groups whose spec sections do not exist; `lat check` would reject them. | `wave-i-certifications-programs.test.ts:46,257,444`; `w6-livestock-environment.test.ts:41`; `p0-land-integrity.test.ts:106` · 2,3 |
| F-02 | **High** | 85 test files / 235 `describe` groups have zero `@lat:` refs and appear nowhere in `lat.md/` — the reverse alignment direction is unenforced and invisible. Includes a currently failing test. | `tests/unit/**`, `tests/unit/engine/**`, `tests/unit/runner/**`, `tests/unit/tools/**` · 2,3 |
| F-03 | **High** | The enforcement gate itself is unavailable: `lat` CLI absent, MCP `lat_check` returns "Check failed", no LLM key for search. | environment / `package.json` scripts · 6 |
| F-04 | **Medium-High** | 34 refs use a non-canonical short form (`unit-engine#<Leaf>`) that drops the H1; documented form is `file#Heading#SubHeading`. If subsection-tail resolution is not supported, 34 leaves become unreferenced and 34 refs dangle. | 29 engine test files + 2 H3-group files · 2,3 |
| F-05 | **Medium-High** | `P0 contract integrity` leading paragraph is 321 chars (>250); a hard `lat check` failure. | `lat.md/tests/unit-engine.md:1915-1917` · 1,4,5 |
| F-06 | **Medium** | Over-broad specs: one spec stands for 6 describe groups in `p0-contracts-integrity.test.ts`; 6 more files have groups with no ref of their own. | `unit-engine.md:1915`; 7 test files · 4 |
| F-07 | **Medium** | Stale `Covers … with N tests` counts — 39 of 368 referenced files disagree with the source (one spec overstates by 12). | `unit-tools.md:55`, `unit-engine.md`, `unit-runner.md` · 5 |
| F-08 | **Medium** | Three descriptions contain un-expanded `${…}` template fragments, so the spec's "identity" sentence is meaningless. | `unit.md:41`; `unit-runner.md:305`; `unit-persistence.md:65` · 1,5 |
| F-10 | **Medium** | Validation baseline unstable: full `bun test` crashes on 1.4.4 and times out on 1.3.14; one reproduced failure in an unlinked group. | `tests/unit/agent-readiness-v2-crossfile.test.ts:56` · 6 |
| F-09 | **Low** | Malformed section names: 2 headings with a stray leading `/`, 24 empty `()` suffixes, 2 heading/description mismatches. | `unit-engine.md`, `unit-tools.md`, `unit-runner.md`, `unit-providers.md` · 1,5 |
| F-11 | **Info (works)** | The canonical core is sound: 777/777 leaves referenced exactly once, 743 canonical refs, no duplicates, no missing `Covers` targets, types pass. | all · 1,2,6 |

---

## F-01 — High — 5 dangling code references

- **Evidence:** each target below was searched with `grep -F` across `lat.md/**/*.md` and has
  **no** matching section, yet the comment sits immediately above a real describe:
  - `tests/unit/engine/wave-i-certifications-programs.test.ts:46` →
    `[[unit-engine#Engine unit tests#wave I certification and program fixes]]`; describe at `:47`
    (6 tests).
  - `tests/unit/engine/wave-i-certifications-programs.test.ts:257` →
    `[[unit-engine#Engine unit tests#wave I ecosystem and finance tool fixes]]`; describe at `:258`
    (4 tests).
  - `tests/unit/engine/wave-i-certifications-programs.test.ts:444` →
    `[[unit-engine#Engine unit tests#wave I engine wiring fixes]]`; describe at `:445` (2 tests).
  - `tests/unit/engine/w6-livestock-environment.test.ts:41` →
    `[[unit-engine#Livestock environmental seams]]`; describe `W6 livestock environmental seams`
    at `:42` (11 tests).
  - `tests/unit/tools/p0-land-integrity.test.ts:106` →
    `[[unit-tools#Tool unit tests#p0 land integrity]]`; describe at `:107` (6 tests).
  SKILL.md:186,207 state `lat check` flags dangling code refs.
- **Effect:** `lat check` cannot pass; five live test groups have no spec that says what they
  verify or why, so a future edit to them is unreviewable through the spec gate.
- **Fix — PROPOSED (append to `lat.md/tests/unit-engine.md` and `lat.md/tests/unit-tools.md`;
  no test edit needed because the targets are already correct):**

  ```markdown
  ## wave I certification and program fixes
  Verifies wave I certification fixes: organic certification has a reachable one-season transitional profile, and related program actions settle through the public tool surface.
  Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 6 tests.

  ## wave I ecosystem and finance tool fixes
  Verifies wave I ecosystem and finance fixes: cancelling an enrollment posts a permanence clawback and the associated finance/program state stays consistent.
  Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 4 tests.

  ## wave I engine wiring fixes
  Verifies wave I engine wiring: drying regrades a high-moisture lot for direct engine callers and the downstream read paths agree with the dispatcher path.
  Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 2 tests.

  ## Livestock environmental seams
  Verifies W6 livestock environmental seams: thermal indices are calibrated and agree with the live bands, and the environmental stress flags agree across the engine and observation paths.
  Covers [[tests/unit/engine/w6-livestock-environment.test.ts]] with 11 tests.

  ## p0 land integrity   (in unit-tools.md)
  Verifies p0 land integrity: sell_land ignores caller price and basis and settles from the engine quote, and auction bid paths keep caller-controlled terms from changing settlement.
  Covers [[tests/unit/tools/p0-land-integrity.test.ts]] with 6 tests.
  ```

  Full insertion guidance in [step-3](step-3-fix-missing-links.md) §3.1.

## F-02 — High — 85 test files / 235 test groups with no spec backlink

- **Evidence:** scanning all 462 `tests/**/*.ts` files: 1,031 `describe` blocks, 802 `@lat:`
  comments; **85 files with ≥1 describe and zero `@lat:`**, totalling **235 unlinked groups**.
  None of those 85 paths occurs anywhere in `lat.md/**/*.md`. Largest:
  `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` (12),
  `tests/unit/agent-readiness-v2-crossfile.test.ts` (11),
  `tests/unit/agent-readiness-wave-h.test.ts` (10),
  `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` (9),
  `tests/unit/engine/v3-finance-wiring.test.ts` / `v3-w3b-owned-fixes.test.ts` /
  `w2-soil-water-nutrient-physics.test.ts` (7 each),
  `tests/unit/runner/caveat-fixes.test.ts` / `tests/unit/tools/root-crop-disease-fixes.test.ts`
  (6 each). All 85 files are dated 2026-11-21…23 (7 / 65 / 13), after the spec files
  (2026-11-16…20).
  A group in one of them is currently red: `tests/unit/agent-readiness-v2-crossfile.test.ts:56`
  (`12 pass / 1 fail`, see F-10). No `scripts/check-*-test*` exists and `bun test` selects all
  suites, so no gate detects this direction.
- **Effect:** the "adding a test group without its spec is visible in review" promise in
  `lat.md/testing.md:17` is false for ~23% of describe blocks. `lat check` only enforces
  spec→code, so these tests can drift (including fail) without any spec signal.
- **Fix — PROPOSED policy (not a bulk edit):**
  1. Add one leaf per describe for the two failing/readiness-crossfile groups first (a new
     `lat.md/tests/unit-agent-readiness.md` registered in `lat.md/tests/tests.md` is preferable
     to growing the 3,071-line `unit-engine.md`) and place one `// @lat:` above each describe.
  2. Group the v3/w9/caveat/root-crop/insurance/coop families under focused H2s with H3 leaves,
     one code ref per leaf.
  3. Only retarget an existing spec when the group is provably the same assertions, and never
     give an already-referenced leaf a second ref.
  4. Add a warn-only CI script that lists describe blocks lacking an adjacent `@lat:` (baseline
     235), then ratchet the count to zero. No test is deleted or weakened.

## F-03 — High — the `lat check` gate is non-functional in this environment

- **Evidence:** `which lat` → empty; `lat check` → `command not found`; MCP `lat_check` →
  "Check failed"; `lat_locate`/`lat_search` return no sections/no results. `lat.md/.cache/**`
  exists but the tools cannot read it. The other two gates behave differently: `bun run types`
  passes, `bun test` is unstable (F-10).
- **Effect:** none of the three alignment checks (dangling refs, unreferenced leaves, leading
  paragraphs) can be certified here; all F-01…F-09 conclusions rest on the manual equivalent in
  steps 1–3.
- **Fix — PROPOSED (environment, not repo):** install the `lat.md` CLI on PATH or expose a
  working MCP endpoint, and provide `LAT_LLM_KEY` / `LAT_LLM_KEY_FILE` / `LAT_LLM_KEY_HELPER`
  for semantic search if needed. Then re-run `lat check` and require 0 errors before merging
  the F-01/F-05 fixes. No repository file is changed by this step.

## F-04 — Medium-High — 34 non-canonical short-form references

- **Evidence:** `.agents/skills/lat-md/SKILL.md:74-79` defines the short form as
  `file#Heading#SubHeading`; 743 refs follow the canonical `file#Engine unit tests#<Leaf>` form,
  while 34 drop the H1. 29 are `unit-engine#<H2>` (e.g.
  `tests/unit/engine/advanced-reproduction.test.ts:36` → `unit-engine#Advanced reproduction`),
  2 are `unit-engine#Work order recovery alerts#<H3>` (`work-order-recovery-alerts.test.ts:26,46`)
  and 3 are `unit-engine#Livestock fee postings keep cash consistent with the ledger#<H3>`
  (`livestock-husbandry-cash.test.ts:45,60,77`). All 34 target real leaf sections.
- **Effect:** resolution depends on an undocumented subsection-tail fallback. If the resolver
  requires the heading chain, those 34 leaves look unreferenced *and* those 34 refs look
  dangling — a 68-error swing from a single implementation detail.
- **Fix — PROPOSED comment-text-only rewrite:** insert `Engine unit tests#` after the file stem
  in all 34 comments; the full file:line → proposed-target table is in
  [step-3](step-3-fix-missing-links.md) §3.2. Preserve the paired cross-document backlinks
  (`crops#Forage enterprise` at `forage.test.ts:100`, etc.) verbatim — they are different
  sections and do not count as duplicate spec mentions.

## F-05 — Medium-High — 321-character leading paragraph

- **Evidence:** `lat.md/tests/unit-engine.md:1915` `## P0 contract integrity`; the first
  paragraph at `:1917` measures 321 characters after stripping wiki links, against the 250
  limit enforced by SKILL.md:40,62,208.
- **Effect:** deterministic `lat check` failure once the tool is restored; the section's
  search/RAG identity is diluted by six semicolon-joined behaviours.
- **Fix — PROPOSED replacement at `:1917` (243 chars, keeps every behaviour):**

  ```markdown
  Verifies P0 contract integrity: caller floor/basis terms are clamped, calibrated fees resist overrides, shortfalls set a default marker and buyback payable, appeals need evidence, force-majeure reads share state, and shrink is not a shortfall.
  ```

  Or adopt the 133-char narrowed paragraph plus the five-way split in F-06/[step-4](step-4-split-over-broad-specs.md).

## F-06 — Medium — one spec standing in for several test groups

- **Evidence:** `tests/unit/engine/p0-contracts-integrity.test.ts` has 6 describes
  (`:70,116,138,218,259,290`, 2+1+2+1+1+3 = 10 tests) but a single `@lat:` at `:69` pointing to
  `unit-engine#Engine unit tests#P0 contract integrity` (`unit-engine.md:1915`, "with 10 tests").
  Other partial files: `bees.test.ts:715` (`derived split readiness and winter risk`),
  `scheduler-gate.test.ts:706` (`trafficability override`),
  `spatial-nutrients-spray-health.test.ts:107` (`P/K burn band…`),
  `weather-calibrated-live.test.ts:219` (`default calibrated packs` — all 4 describes there have
  only cross-doc `weather#…` refs, no test-spec ref),
  `nmp-compliance.test.ts:179` (`manure management plan applicability`),
  `memory.test.ts:395` (`get_memory tool`).
- **Effect:** a reviewer cannot tell which assertions a spec covers; five describe groups in the
  p0 file are invisible to the spec graph even though the file is "referenced".
- **Fix — PROPOSED:** narrow the P0 H2 and add five sibling leaves + five `// @lat:` comments
  immediately above the matching describes (exact text and counts in step 4 §4.1); add one new
  leaf and one comment per unlinked describe in the six other files (step 4 §4.2). No assertion
  is changed; all 10 P0 tests stay covered.

## F-07 — Medium — stale "with N tests" counts

- **Evidence:** 39 of 368 `Covers [[tests/…]] with N tests` claims disagree with a literal
  `^\s*test\(` count. Verified extreme: `lat.md/tests/unit-tools.md:55` claims 16 tests for
  `one-off task dispatch ()`, but `tests/unit/tools/delegation-supervision.test.ts:32-169`
  contains 4; the seven delegation-supervision leaves sum to 28 declared vs 16 actual. Other
  examples: `crop-animal-expansion` 9→15, `apiary-tools` 9→14, `specialty-settle-input` 6→10,
  `scheduler-gate` 9→13. **Caveat:** `tests/integration/providers-live.test.ts` declares 2 but
  has 0 literal `test(` calls because both use `test.skipIf(...)` (`:52,:73`) — its count is
  correct, so a naive bulk recount would introduce errors.
- **Effect:** the spec's stated scope is untrustworthy; reviewers may believe coverage exists
  where a describe was removed, or miss tests added later.
- **Fix — PROPOSED:** recompute counts per covered describe block (accounting for
  `skipIf`/`test.each`/loops), then update only the confirmed `Covers` lines. For F-06's split,
  the per-group counts are given explicitly (3/2/1/1/3). Do not touch integration's 2.

## F-08 — Medium — template-literal residue in descriptions

- **Evidence:** `lat.md/tests/unit.md:41` …`${f} matches ${re.source}: false`;
  `lat.md/tests/unit-runner.md:305` …`3 days, ${executionPath} path: ticks === days * 4`;
  `lat.md/tests/unit-persistence.md:65` …`migrates schema version ${version} and backfills its snapshot`.
  The source test names are `tests/unit/parallel-no-clock.test.ts:40-41` (regex source check over
  7 files), `tests/unit/runner/phase-ownership.test.ts:29-30` (`['dispatcher','direct']`) and
  `tests/unit/persistence/run-store.test.ts:113-114` (`[1, 2, 4]`).
- **Effect:** the section's one-sentence identity is unreadable and strategy-blind; contradicts
  SKILL.md:38-40 ("what the test verifies and why").
- **Fix — PROPOSED replacements:** `spatial/parallel and grid source files contain no wall-clock
  or unseeded-randomness call`; `for both dispatcher and direct paths, 3 days yields ticks ===
  days * 4`; `migrates legacy schema versions 1, 2 and 4 and backfills each snapshot`. Exact
  diff table in [step-5](step-5-keep-descriptions-truthful.md) §5.2.

## F-10 — Medium — validation baseline is red/unstable

- **Evidence:** `bun` not on PATH; using `/workspace/.tools/bun` (v1.4.4, despite
  `package.json` requiring 1.3.14): full `bun test` crashed after 161 s with
  `panic(main thread): abort() called`, exit 134, after printing a failure; a filtered re-run
  timed out at 600 s. `/workspace/.tools/bun1314/bin/bun test` (v1.3.14) also timed out at 500 s.
  Isolated reproduction: `bun test tests/unit/agent-readiness-v2-crossfile.test.ts` →
  `12 pass / 1 fail`, exit 1, at `:56`
  (`Expected: "manage_bees" / Received: "send_to_processing"`). The golden suite passes with
  1.3.14 (`5 pass / 0 fail`). `bun run types` passes (`tsc --noEmit`, exit 0). `lat check`
  unavailable (F-03), so `bun run check` cannot be certified.
- **Effect:** no green end-to-end gate exists to confirm that alignment fixes preserve
  behaviour; the one failing group is itself unlinked (F-02).
- **Fix — PROPOSED:** (1) restore a working `lat` gate (F-03); (2) run the full suite on a
  machine where Bun does not crash, using the pinned 1.3.14 binary; (3) treat the apiary
  observation assertion as a separate behaviour bug — fix `observation.opportunities[0].tool`
  for the apiary case rather than editing the spec or deleting the test; (4) re-run
  `bun run check` last. No repository file was changed to make a check pass in this audit.

## F-09 — Low — malformed section names and mismatched headings

- **Evidence:** `lat.md/tests/unit-engine.md:807` `## / chains data, walking and season
  orchestration` and `:1945` `## / action-tool execution` have a stray leading `/`; 24 headings
  end in empty `()` (`unit-tools.md:51,57,63,69,75,81,87,165,171,177,183,189,195,201,207,213,219`;
  `unit-engine.md:2589,2595,2601,2607,2613,2619`; `unit-runner.md:165`), mirroring literal `()` in
  describe names; `unit-providers.md:21` `core tool argument cheat-sheet` vs its description at
  `:23` about the provider prompt, and `:45` `…match batch outcomes` vs `:47` `…match outcomes`.
- **Effect:** unstable link targets and ambiguous section identity; cosmetic but visible in
  `lat check` output and RAG context.
- **Fix — PROPOSED:** strip the leading `/` and the trailing ` ()` from the heading **and** update
  the matching `@lat:` target in the same change (e.g. `unit-engine.md:807` pairs with
  `tests/unit/engine/events-chains-e.test.ts:239`; `unit-tools.md:51` pairs with
  `tests/unit/tools/delegation-supervision.test.ts:32`; `unit-runner.md:165` pairs with
  `tests/unit/runner/livestock-flows-e.test.ts:171`). Align the two `unit-providers.md` heading/
  description pairs on one name. Leave `§B…`/`§E…` plan labels unchanged.

## F-11 — Info (works) — the canonical backlink core is sound

- **Evidence:** 777 enforced leaves (774 H2 − 2 parents + 5 H3), each with exactly one code ref:
  743 canonical + 34 short-form; zero duplicates, zero unreferenced leaves. All 772
  `Covers [[tests/…]]` targets exist. `require-code-mention: true` is present on all 18 suite
  files. `@lat:` comments are adjacent to their `describe` (earliest `architecture.test.ts:5`),
  never stranded at the top of a file. `lat.md/testing.md:15-17` accurately describes the
  intended backlink model; `bun run types` passes and the golden suite passes on 1.3.14.
- **Effect:** the fix scope is additive — restore 5 missing specs, canonicalize 34 refs, backfill
  unlinked groups and refresh prose. No existing test or assertion needs deletion.
- **Fix:** none required. Preserve the 743 canonical refs and all 20 cross-document backlinks
  verbatim when applying F-01…F-09.

## Recommended fix order

1. **F-03 (prerequisite)** — restore a working `lat check` so the remaining fixes can be certified.
2. **F-01** — append the 5 missing spec sections; eliminates all dangling refs.
3. **F-05 + F-06** — narrow/split `P0 contract integrity` (fixes the hard 321-char violation and
   5 unlinked describes in one edit).
4. **F-04** — normalize the 34 short-form refs; re-run the manual coverage scan at 782/782.
5. **F-08 + F-09** — refresh descriptions/headings, updating paired `@lat:` targets atomically.
6. **F-07** — recompute test counts per describe after 1–5 settle, with the `skipIf` caveat.
7. **F-02** — backfill the 85 unlinked files in priority order and add the warn-only drift script.
8. **F-10** — independently fix the failing apiary assertion, then re-run types, tests, `lat check`
   and `bun run check` (F-11 needs no change).

## Analysis-only attestation

No file was created, edited, renamed or deleted outside
`code-quality/test-spec-alignment/`. All line numbers, counts and quoted text were read from the
working tree at audit time; every "Fix" is a proposal for a later, separate implementation
request. No `tests/golden/**` fixture, comparability note, `lat.md/` section, source module,
config or generated file was modified.
