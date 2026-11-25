# Findings and fixes — test/spec alignment (v2)

Severity-ranked, source-verified findings from a read-only audit of FarmBench's enforced test
specs (`lat.md/tests/**`, `lat.md/testing.md`, root `README.md` / `CONTRIBUTING.md`) against every
`@lat:` reference in `tests/**/*.ts`. "Source-verified" means each heading, description, comment
and test body cited was read from the current working tree; reconciliation was done with direct
file scans because the `lat` gate is unavailable (F-10).

**No repository file was changed.** Every **Fix** is proposed text/detail for a later, separate
implementation request. No live model provider was invoked; no golden fixture, assertion, seed,
config, `lat.md/` section, or generated file was modified.

## Summary table (in-scope findings)

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **Critical** | 3 dangling `@lat:` targets — test groups whose spec sections do not exist; a hard `lat check` failure. | `tests/unit/p0-canonical-persistence.test.ts:41,137`; `tests/unit/validity/release-verifiers.test.ts:79` · 2,3 |
| F-02 | **High** | Reverse-alignment regression: 132 files / 365 `describe` groups have zero `@lat:` and appear nowhere in `lat.md/` (prior: 85 / 235). | `tests/unit/**`, `tests/unit/engine/**`, `tests/unit/runner/**`, `tests/unit/tools/**` · 2,3,4 |
| F-04 | **Medium** | 35 refs use short form `unit-engine#<Leaf>` (drops H1); documented form is `file#Heading#SubHeading`. Resolution relies on tail matching. | ~30 engine test files · 2,3 |
| F-05 | **Medium** | 3 descriptions still contain un-expanded `${…}` template fragments. | `unit.md:41`; `unit-runner.md:305`; `unit-persistence.md:65` · 1,5 |
| F-06 | **Medium** | Over-broad: `P0 contract integrity` is the sole spec for 6 distinct describes (10 tests). | `lat.md/tests/unit-engine.md:1915`; `p0-contracts-integrity.test.ts:69` · 4 |
| F-07 | **Medium** | Stale `Covers … with N tests`: `one-off task dispatch ()` declares 16, its describe has 4. | `lat.md/tests/unit-tools.md:55` · 5 |
| F-09 | **Low** | Malformed headings: 2 stray leading `/`, 24 empty `()` suffixes (paired `@lat:` targets drift-prone). | `unit-engine.md`, `unit-tools.md`, `unit-runner.md` · 1,5 |
| F-11 | **Info (works)** | All 785 enforced leaves have exactly one code ref; 0 unreferenced, 0 duplicate; types and targeted tests pass; prior 5 dangling refs / 321-char paragraph / failing apiary test are now fixed. | all · 1,2,6 |

## Out-of-scope blockers (environment, no repo fix)

| ID | Severity | Blocker |
|---|---|---|
| F-10 | **High (blocker)** | `lat check` gate unavailable: no `lat` binary on PATH; plugin `lat_check` → `Check failed`, `lat_locate`/`lat_search` empty. Cannot certify the spec gate here. |
| F-08 | **Info (blocker)** | Full `bun test --seed 1` times out (exit 124 after 280 s, only version banner); `bun run check` therefore not certified. Targeted/golden suites pass. |
| F-12 | **Info (blocker)** | `git status --short` fails with "detected dubious ownership"; git config intentionally not changed. |

---

## F-01 — Critical — 3 dangling code references (NEW regression)

**Evidence** — each target was searched across all `lat.md/**/*.md` (`grep -rniE '^#+ .*(canonical state invariants|P0 persistence invariants|release verifiers)'`) and `lat.md/` for any mention of the test files; both returned **NONE**. The comments sit immediately above real describes:

- `tests/unit/p0-canonical-persistence.test.ts:41` → `// @lat: [[unit-core#Core unit tests#canonical state invariants]]`; `describe('canonical state invariants', …)` at `:42`, 7 tests (`:43,50,73,83,101,109,121`).
- `tests/unit/p0-canonical-persistence.test.ts:137` → `// @lat: [[unit-persistence#Persistence unit tests#P0 persistence invariants]]`; `describe('P0 persistence invariants', …)` at `:138`, 2 tests (`:139,193`).
- `tests/unit/validity/release-verifiers.test.ts:79` → `// @lat: [[unit-validity#Validity unit tests#release verifiers]]`; `describe('release verifiers and rankability', …)` at `:80`, 3 tests (`:81,94,100`).

**Effect** — `AGENTS.md`/`SKILL.md`: `lat check` flags a code reference pointing to a nonexistent section, so the gate cannot pass. Three live test groups have no spec describing what/why, so edits to them are unreviewable through the spec gate. The tests themselves pass (`12 pass / 0 fail`, V-05).

**Fix — PROPOSED (additive; no test/comment edit needed — the target strings are already correct):** append three leaf sections. Full text in [step-3 §3.1](step-3-fix-missing-links.md).

`lat.md/tests/unit-core.md` (under `# Core unit tests`):
```markdown
## canonical state invariants

Verifies P0 canonical state invariants: session mutation changes the state hash, provenance stays out of it, cellM-10 standard matches the default, embedded catalog objects are rejected, ids are not reused, negative/fractional quantities fail.

Covers [[tests/unit/p0-canonical-persistence.test.ts]] with 7 tests.
```
`lat.md/tests/unit-persistence.md` (under `# Persistence unit tests`):
```markdown
## P0 persistence invariants

Verifies P0 persistence invariants: retried phase commits dedup snapshot and timeline ids while keeping the final tick row, and tampered ledger rows fail their stored digest when read back.

Covers [[tests/unit/p0-canonical-persistence.test.ts]] with 2 tests.
```
`lat.md/tests/unit-validity.md` (under `# Validity unit tests`):
```markdown
## release verifiers

Verifies release verifiers: validityReleaseReport publishes only with real verifiers, a single ranked attempt blocks publication, and the publish CLI refuses a one-run board.

Covers [[tests/unit/validity/release-verifiers.test.ts]] with 3 tests.
```
Leading paragraphs are 243/189/174 chars (≤250). Do **not** retarget the existing comments to already-referenced leaves — that would create three duplicates. After the fix: 788 leaves / 788 leaf-refs, exactly one each, 0 dangling.

## F-02 — High — reverse alignment regressed (132 files / 365 unlinked groups)

**Evidence** — scanned 519 `tests/**/*.ts` files containing 1,183 `describe` blocks; 132 files with ≥1 describe and **zero** `@lat:` remain, totalling 365 unlinked groups (prior audit: 85 files / 235 groups). Largest: `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` (12), `tests/unit/agent-readiness-v2-crossfile.test.ts` (11), `tests/unit/agent-readiness-wave-h.test.ts` (10), `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` (9), `tests/unit/w3-storage.test.ts`, `tests/unit/engine/p2-capacity-night-controls.test.ts`, `v3-finance-wiring.test.ts`, `v3-w3b-owned-fixes.test.ts`, `w2-soil-water-nutrient-physics.test.ts` (7 each). `lat.md/testing.md:17`'s visibility promise fails for ~31% of describes. `lat check` enforces only spec→code, so no gate detects this.

**Fix — PROPOSED policy (not a bulk edit):** (1) new `lat.md/tests/unit-agent-readiness.md` (frontmatter + H1), registered in `lat.md/tests/tests.md`, seeded with the readiness crossfile groups, one leaf + adjacent `@lat:` each; (2) group v3/w9/caveat/root-crop/insurance/coop families under focused H2/H3 leaves; (3) retarget an existing spec only when assertions provably match and never double-reference a leaf; (4) add a warn-only `scripts/check-test-backlinks.ts` baselined at 365, ratchet to zero. No test is deleted or weakened. Detail in [step-3 §3.2](step-3-fix-missing-links.md).

## F-04 — Medium — 35 non-canonical short-form references

**Evidence** — `SKILL.md:74-79` documents `file#Heading#SubHeading`; 750 leaf-resolving refs include the H1, 35 omit it (e.g. `tests/unit/engine/advanced-reproduction.test.ts:36` → `unit-engine#Advanced reproduction`; `work-order-recovery-alerts.test.ts:26,46`; `livestock-husbandry-cash.test.ts:45,60,77` for three H3 leaves). All 35 target real leaves; no spec file has duplicate heading titles, so resolution is currently unambiguous.

**Effect/uncertainty** — resolution depends on lat's tail-match fallback. If a future resolver requires the full chain, 35 leaves look unreferenced and 35 refs dangle — a 70-error swing from one implementation detail.

**Fix — PROPOSED comment-text-only rewrite:** insert `Engine unit tests#` after the file stem in all 35 comments (full list in step 2). Preserve the 34 cross-document backlinks verbatim — different sections, not duplicate spec mentions.

## F-05 — Medium — template-literal residue in descriptions

**Evidence / before → after:** see the three-row table in [step-5 §5.2](step-5-keep-descriptions-truthful.md): `lat.md/tests/unit.md:41` (`${f} matches ${re.source}: false`), `lat.md/tests/unit-runner.md:305` (`${executionPath} path`), `lat.md/tests/unit-persistence.md:65` (`schema version ${version}`). Source names: `tests/unit/parallel-no-clock.test.ts:40-41`, `tests/unit/runner/phase-ownership.test.ts:29-30`, `tests/unit/persistence/run-store.test.ts:113-114`.

**Fix — PROPOSED:** replace each identity sentence with the concrete wording in step 5 (≤250 chars each), preserving coverage.

## F-06 — Medium — one spec standing in for six test groups

**Evidence** — `lat.md/tests/unit-engine.md:1915` `## P0 contract integrity` (paragraph at `:1917`, 243 chars, within limit; `Covers … with 10 tests.` at `:1919`) is the sole spec for six describes in `tests/unit/engine/p0-contracts-integrity.test.ts` (`:70,116,138,218,259,290` = 2+1+2+1+1+3 = 10 tests) via one comment at `:69`. Other partial files: `bees.test.ts:717`, `scheduler-gate.test.ts:706`, `weather-calibrated-live.test.ts:219` (4 describes with only cross-doc `weather#…` refs, no spec ref), `nmp-compliance.test.ts:179`.

**Fix — PROPOSED:** narrow the H2 and add five H3 leaves + five adjacent comments (exact text/counts in [step-4 §4.1](step-4-split-over-broad-specs.md)); add one leaf + comment per unlinked describe in the other files. All 10 tests remain covered.

## F-07 — Medium — stale `with N tests` count

**Evidence** — `lat.md/tests/unit-tools.md:55`: `Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 16 tests.` The group `describe('one-off task dispatch ()', …)` at `tests/unit/tools/delegation-supervision.test.ts:32` has 4 tests (`:33,82,118,170`); sibling leaves correctly declare 3/2/2/2/1/2 for their own groups.

**Fix — PROPOSED:** change **16 → 4** on that line. Recompute other counts per described group, not per file: `tests/integration/providers-live.test.ts` uses `test.skipIf` (`:52,:73`) so its declared 2 is correct despite zero literal `test(` calls.

## F-09 — Low — malformed headings

**Evidence** — stray `/`: `lat.md/tests/unit-engine.md:807` (`## / chains data, walking and season orchestration`), `:1945` (`## / action-tool execution`). 24 headings end in empty `()` (6 in `unit-engine.md:2589…2619`, 17 in `unit-tools.md:51…219`, 1 in `unit-runner.md:165`), mirroring literal `()` in describe names.

**Fix — PROPOSED:** strip the leading `/` and trailing ` ()` from headings **and** the paired `@lat:` targets atomically (e.g. `unit-tools.md:51` ↔ `tests/unit/tools/delegation-supervision.test.ts:32`). Keep `§B…`/`§E…` plan labels.

## F-11 — Info (works) — the enforced core is sound

**Evidence** — 785 enforced leaves across 17 files, each with exactly one code ref (750 canonical + 35 short form); 0 zero, 0 duplicate, 0 non-leaf targets, 0 ambiguous resolutions; all 822 comments immediately precede a describe/it/test; 34 legitimate cross-document backlinks; all `Covers [[tests/…]]` targets exist; all leading paragraphs present and ≤250 chars; `bun run types` PASS; targeted tests for the 3 dangling-ref files PASS (12/0); `bun test tests/golden` PASS (5/0); the prior failing `agent-readiness-v2-crossfile.test.ts --seed 1` now PASS (13/0); prior F-05 321-char paragraph is now 243; prior 5 dangling targets (`wave I …` ×3, `Livestock environmental seams`, `p0 land integrity`) now exist.

**Fix:** none. Preserve these links verbatim when applying F-01/F-04/F-05/F-06/F-07/F-09.

---

## F-10 — High (blocker, out of scope) — `lat check` gate unavailable

**Evidence** — `which lat` empty; plugin `lat_check` → `Check failed`; `lat_locate`/`lat_section`/`lat_refs`/`lat_search` return empty results; `node_modules/.bin/` has no `lat`. All spec-side findings therefore rest on direct source scans.

**Fix — PROPOSED (environment, not repo):** install the `lat.md` CLI on PATH or expose a working MCP endpoint (and `LAT_LLM_KEY*` if semantic search is needed), then require `lat check` → 0 errors before landing F-01. No repository file changed by this step.

## F-08 — Info (blocker) — full test baseline unstable

**Evidence** — `bun test --seed 1` under `timeout 280` exited 124 with only the version banner (V-08); prior audit observed crash/timeout too. `bun run check` ends in `bun test`, so it was not certified. Targeted and golden suites pass.

**Fix — PROPOSED:** run the full suite on a host/binary where it completes, then re-run types and `lat check` last. Do not edit assertions to make a check pass.

## F-12 — Info (blocker) — git dubious ownership

**Evidence** — `git status --short` → `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`. Per operator instruction, git config was not changed.

---

## Recommended fix order

1. **F-10 (prerequisite)** — restore the `lat` gate; then establish the 3-dangling baseline.
2. **F-01** — append the 3 spec sections; eliminates every dangling ref, restores `lat check`.
3. **F-06 + F-07** — split `P0 contract integrity` and correct the stale count.
4. **F-04** — canonicalize the 35 short-form refs; confirm 788/788 exactly-once.
5. **F-05 + F-09** — refresh descriptions/headings, updating paired `@lat:` targets atomically.
6. **F-02** — backfill unlinked groups in priority order and add the warn-only drift script.
7. **F-08** — full suite + `bun run check` on a stable host; no assertion weakened.

## Analysis-only attestation

No file was created, edited, renamed or deleted outside `code-quality-v2/test-spec-alignment/`.
All line numbers, counts, headings and quoted text were read from the working tree at audit time;
every "Fix" is a proposal for a later, separate implementation request. No `tests/golden/**`
fixture, `lat.md/` section, source module, config or generated file was modified.
