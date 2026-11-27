# lat.md backlink coverage — analysis-only audit (v2)

Read-only, source-verified audit of FarmBench's `lat.md/` knowledge graph and its `// @lat:` source backlinks. No repository file was edited. Every proposed fix is text-only in [findings-and-fixes.md](findings-and-fixes.md).

This is an **independent re-audit** against current source. The earlier `code-quality/lat-md-backlink-coverage/` report was used only as a light cross-check; every finding below was re-derived from current files with fresh evidence.

## Scope / rules honoured

- Read the non-test `lat.md/` docs, `README.md`, `CONTRIBUTING.md`, and `AGENTS.md` first. Did not read `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**` as design docs (test docs were inspected only as out-of-scope evidence).
- No source, test, config, `lat.md/`, README, generated file, or cache was modified intentionally. Output exists only under this folder.
- Read-only commands used: custom Node scanners (in `/tmp/opencode`, outside the repo), `lat check` (opencode tool + cached CLI), `bun run check`, Biome, greps, `ls`/`stat`. No live model provider; no seed-dependent reproduction was needed.

## Index

| Document | Covers prompt step |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | §3.1 Inventory — exports and `@lat:` backlinks |
| [step-2-section-coverage.md](step-2-section-coverage.md) | §3.2 Section coverage — undocumented symbols |
| [step-3-link-specificity.md](step-3-link-specificity.md) | §3.3 Link specificity — whole-file → symbol links |
| [step-4-leading-paragraphs.md](step-4-leading-paragraphs.md) | §3.4 Leading paragraphs (≤250 chars) |
| [step-5-navigation.md](step-5-navigation.md) | §3.5 Navigation reachability |
| [step-6-validation.md](step-6-validation.md) | §3.6 Validation — `lat check`, `bun run check`, command output evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, in-scope vs out-of-scope, concrete proposed fixes |

## Headline result

The graph is largely healthy (2,373 symbol-specific links; all checked symbol targets resolve to real declarations), but the previously-reported anchor backlink work was **not actually applied**: all four named lifecycle anchors still lack their own `@lat:` comments. 30 zero-backlink modules are linked into from prose, ~54 doc-named exports have no backlink, 10 whole-file links name a specific export, and navigation still cannot reach those subsystems. Three dangling test-spec `@lat:` comments (out of scope) keep `lat check` red. Both validation commands are blocked by environment filesystem EIO.
