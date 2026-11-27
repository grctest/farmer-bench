# Test-spec alignment audit (v2) — index

Read-only, source-verified audit of FarmBench's enforced test specifications (`lat.md/tests/**`,
`lat.md/testing.md`, root `README.md` / `CONTRIBUTING.md`) against the `// @lat:` references in
`tests/**/*.ts`. Produced under `code-quality-prompts/09-test-spec-alignment.md` with the
operator's overrides: output root `code-quality-v2/test-spec-alignment/`, **analysis only**.

**No repository file was changed.** Every "fix" below is proposed text in
[findings-and-fixes.md](findings-and-fixes.md), including exact file, symbol, and concrete
before/after. No live model provider was invoked; no test, spec, config, fixture, or generated
file was edited.

## Documents (one per step of §3 of the prompt)

| Step | Document | Question it answers |
|---|---|---|
| 1 — Spec inventory | [step-1-spec-inventory.md](step-1-spec-inventory.md) | Which leaf specs exist, and are their leading paragraphs valid? |
| 2 — Code coverage | [step-2-code-coverage.md](step-2-code-coverage.md) | Does every enforced spec leaf have exactly one `@lat:` ref, and vice versa? |
| 3 — Fix missing links | [step-3-fix-missing-links.md](step-3-fix-missing-links.md) | Which refs dangle, and what exact spec sections/backlink moves are proposed? |
| 4 — Split over-broad specs | [step-4-split-over-broad-specs.md](step-4-split-over-broad-specs.md) | Where does one spec stand for several distinct `describe` groups? |
| 5 — Keep descriptions truthful | [step-5-keep-descriptions-truthful.md](step-5-keep-descriptions-truthful.md) | Which descriptions/counts/headings have drifted from the test bodies? |
| 6 — Validation | [step-6-validation.md](step-6-validation.md) | What do `lat check`, `bun test`, and `bun run types` actually report here? |
| — | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol-level proposed fixes |
| — | [validation-evidence.md](validation-evidence.md) | Raw, verbatim command outputs used as evidence |

## Headline numbers (mechanically derived; see step docs for method)

| Metric | Value |
|---|---|
| Enforced spec files (`require-code-mention: true`) | **17** per-suite files; `tests.md` root has none |
| Enforced leaf spec sections | **785** (0 with missing/over-250 leading paragraph) |
| `@lat:` refs in `tests/**/*.ts` | **822** |
| Refs resolving to an enforced spec leaf | **785** — exactly **1 per leaf**, **0** zero, **0** duplicate |
| Ref form (leaf-resolving) | 750 canonical `file#H1#leaf`, 35 short-form `file#leaf` |
| Legitimate cross-document backlinks (non-spec sections) | **34** |
| **Dangling code refs (no such section anywhere in `lat.md/`)** | **3** |
| Test files with `describe` blocks but zero `@lat:` refs | **132 files / 365 groups** (prior audit: 85 / 235) |
| `@lat:` comments misplaced away from a describe/it/test | **0** |
| Missing `Covers [[tests/…]]` targets | **0** |

## Findings by severity

- **Critical (1):** F-01 — 3 dangling `@lat:` targets (`p0-canonical-persistence.test.ts:41,137`;
  `release-verifiers.test.ts:79`); a hard `lat check` failure and 3 test groups with no spec.
- **High (1):** F-02 — reverse-alignment regression: 132 files / 365 `describe` groups have no
  spec backlink (was 85 / 235); the "new test group without a spec is visible" promise fails.
- **Medium (4):** F-04 35 short-form refs rely on undocumented tail resolution; F-05 three
  `${…}` template residues; F-06 one over-broad P0 spec standing for 6 describes; F-07 one
  stale `with N tests` count (plus per-describe recount caveat).
- **Low (1):** F-09 malformed headings (2 stray `/` prefixes, 24 empty `()` suffixes).
- **Info (blockers & confirmations):** `lat` gate unavailable; full `bun test` times out;
  git dubious ownership; **all 785 leaves still covered exactly once**; prior audit's 5 dangling
  refs, 321-char paragraph, and failing apiary test are now fixed/confirmed clean.

## Validation snapshot

- `bun run types` — **PASS** (`tsc --noEmit`, exit 0, bun 1.3.14).
- Targeted tests for the 3 dangling-ref files — **PASS** (12 pass / 0 fail).
- `bun test tests/golden` — **PASS** (5 pass / 0 fail).
- Prior-failing `agent-readiness-v2-crossfile.test.ts --seed 1` — **PASS** (13 pass / 0 fail).
- Full `bun test --seed 1` — **TIMEOUT** (exit 124 after 280 s, only version banner emitted).
- `lat check` / `lat_locate` / `lat_search` — **UNAVAILABLE** (`Check failed` / no results);
  the 3 dangling refs and all coverage counts were therefore verified by direct source scan.

## Analysis-only attestation

No file outside `code-quality-v2/test-spec-alignment/` was created, edited, renamed, or deleted.
No `git config` was changed. All line numbers, headings, descriptions and counts were read from
the current working tree; every proposed fix is text for a later, separate implementation request.
