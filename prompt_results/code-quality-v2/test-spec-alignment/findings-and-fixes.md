# Findings and fixes — test-spec alignment (current source)

Severity-ranked. All fixes are **proposals only**; no source, test, config, or `lat.md/` file was changed. Every claim was re-checked against current source. Items that no longer reproduce are listed under **Resolved** at the end.

## T4 — MEDIUM — `bun test` is red while `lat check` is green

**Evidence (runtime-probed):** `bun test` was cut off by a 900 s timeout after recording 23 `(fail)` lines. Failures include `tests/golden/noop-run.test.ts` (catalog hash `408500d4…` vs expected `e0adb84b…`), `tests/unit/p0-canonical-persistence.test.ts:47`, `tests/unit/architecture.test.ts:37`, `tests/unit/tools/schema-handler-parity.test.ts:247`, and multiple dispatcher/processing/manure suites returning `VALIDATION_ERROR`. `lat check` is green (EXIT=0) and `bun run types` is green.

**Impact:** the test-spec gate is meaningful, but the suite it governs cannot currently be used as a green review signal. Spec coverage cannot compensate for failing assertions.

**Exact fix:** resolve the source regressions by owner: golden fixture/catalog drift (determinism audit D4), stale in-place-mutation test (immutability I1), `call-vet.ts` boundary (architecture A2), `enforcePayback` key catalog (validation V1). Re-run `bun test` to completion; do not delete or weaken any test or spec to reach green.

## T1 — LOW — index spec is described as frontmattered but is not

**Evidence (source-verified):** `lat.md/tests/tests.md:1` starts directly with `# Test specifications` and has no YAML frontmatter, while `lat.md/testing.md:17,21` describe `require-code-mention: true` as present on every spec file "not just the index". `lat check` still passes because the index has no leaf sections.

**Exact fix:** either prepend `---\nlat:\n  require-code-mention: true\n---` to `lat.md/tests/tests.md` (harmless: zero leaves), or rewrite `lat.md/testing.md:17,21` to say the flag is opt-in per leaf-bearing file and name the index as the unflagged exception. Prefer the documentation correction if a no-op frontmatter flag is considered noise.

## T2 — LOW — 37 short-form `unit-engine` backlinks

**Evidence (source-verified):** 37 comments use `[[unit-engine#<leaf>]]` rather than `[[unit-engine#Engine unit tests#<leaf>]]`, e.g. `tests/unit/engine/consultation.test.ts:43`, `tests/unit/engine/farm-plan.test.ts:34`, `tests/unit/manure-fixes-settlement.test.ts:74`. Both forms resolve today.

**Exact fix:** rewrite those 37 targets in place to the three-part form, preserving placement and aliases; re-run `lat check`. Mechanical, behaviour-neutral.

## T3 — LOW — `testing.md:19` overstates describe-level backlink placement

**Evidence (source-verified):** prose says each top-level `describe` carries the backlink; actual comments sit at individual `test(...)` calls or at `###` child specs.

**Exact fix:** change the sentence to "Each top-level `describe` maps to a spec leaf; `@lat:` comments are placed at the covering test, or at each child test when the leaf has `###` subsections."

## Resolved since the previous audit

- **HIGH — `unit-engine.md` outside the enforcement gate:** **resolved**. `lat.md/tests/unit-engine.md:1-3` now carries `require-code-mention: true`; `lat check` is green.
- **MEDIUM — docs claim all gates green:** **resolved**. `lat.md/code-quality-improvements.md:33` now records `file-size` and `cycles` failures explicitly.
- **Duplicated/misplaced spec links:** no spec-file target is referenced more than once (791 unique targets, 884 comments); the previously suspected duplication was against design-doc sections, which are not enforced leaves.
