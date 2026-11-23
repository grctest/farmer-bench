# Test-spec alignment audit — index

Read-only, source-verified audit of FarmBench's enforced test specifications (`lat.md/tests/**`)
against the `@lat:` code references carried by the test suites (`tests/**`). Produced under
`code-quality-prompts/09-test-spec-alignment.md`, whose **ANALYSIS ONLY — READ-ONLY AUDIT**
banner governs this work.

**No repository file was changed.** Every fix below is a *proposal* recorded as text in
[findings-and-fixes.md](findings-and-fixes.md). No live model provider was invoked.

## Documents (one per step of §3 of the prompt)

| Step | Document | Question it answers |
|---|---|---|
| 1 — Spec inventory | [step-1-spec-inventory.md](step-1-spec-inventory.md) | Which leaf specs exist, and are their leading paragraphs valid? |
| 2 — Code coverage | [step-2-code-coverage.md](step-2-code-coverage.md) | Does every spec have exactly one `@lat:` comment, and vice versa? |
| 3 — Fix missing links | [step-3-fix-missing-links.md](step-3-fix-missing-links.md) | What are the exact proposed spec sections / backlink moves? |
| 4 — Split over-broad specs | [step-4-split-over-broad-specs.md](step-4-split-over-broad-specs.md) | Where does one spec cover several distinct test groups? |
| 5 — Keep descriptions truthful | [step-5-keep-descriptions-truthful.md](step-5-keep-descriptions-truthful.md) | Where have descriptions drifted from the assertions? |
| 6 — Validation | [step-6-validation.md](step-6-validation.md) | What does `lat check` / `bun test` / `bun run types` actually report here? |
| — | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol-level proposed fixes |

## Headline numbers (mechanically derived, see step docs for method)

| Metric | Value |
|---|---|
| Enforced leaf spec sections (incl. 5 `###`, excl. 2 parents) | **777** |
| `@lat:` references in `tests/**/*.ts` | **802** |
| Canonical refs (`file#H1#H2`) resolving to a test-spec leaf | **743** |
| Non-canonical short-form refs resolving to a real leaf | **34** |
| Dangling refs (no such section anywhere in `lat.md/`) | **5** |
| Cross-document backlinks (legitimate, non-spec sections) | **20** |
| Spec leaves with no code reference at all | **0** |
| Spec leaves referenced more than once | **0** |
| Test files with `describe` blocks but **zero** `@lat:` refs | **85 files / 235 test groups** |
| Test files total / `describe` blocks total | 462 / 1,031 |

## Findings by severity

- **High (3):** 5 dangling code references; 85 entirely unlinked test files; `lat check` gate non-functional.
- **Medium-High (2):** 34 non-canonical short-form references; one 321-character leading paragraph (>250).
- **Medium (4):** over-broad specs; stale "with N tests" counts; template-literal descriptions; unstable `bun test` baseline.
- **Low (1):** malformed section names (`/…` prefixes, empty `()` suffixes, two heading/description mismatches).
- **Info (1):** the canonical backlink core is otherwise sound (no duplicates, no missing `Covers` targets).

## Validation snapshot

- `lat check`: **unavailable** — `lat` not on PATH; MCP `lat_check` returns `Check failed`.
- `bun run types` (`/workspace/.tools/bun run types`): **PASS** (`tsc --noEmit`, exit 0).
- `bun test`: **FAIL / incomplete** — one reproduced failure
  (`tests/unit/agent-readiness-v2-crossfile.test.ts:56`, `12 pass / 1 fail`) and a full-suite
  crash (`panic(main thread): abort() called`, exit 134) on one run, timeout on another.
- `bun run check` was not run to completion: it starts with lint/types and ends in `bun test`.

See [step-6-validation.md](step-6-validation.md) for raw output and the re-run plan.
