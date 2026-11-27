# lat.md backlink coverage — analysis-only audit

Read-only, source-first audit of the `lat.md/` knowledge graph against current source (audited 2026-11-27). No repository file was edited; every proposed change is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior TypeScript engineer responsible for `lat.md/` and its `// @lat:` backlinks. Grounding docs read first: `lat.md/lat.md`, `lat.md/navigation.md`, `lat.md/architecture.md`, `lat.md/public-api.md`, `lat.md/api-barrels.md`, `lat.md/testing.md`, `README.md`, `CONTRIBUTING.md` (plus the rest of the non-test `lat.md/` corpus). `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` were not used as design docs.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | Inventory of exports and `@lat:` backlinks |
| [step-2-section-coverage.md](step-2-section-coverage.md) | Section coverage for undocumented symbols |
| [step-3-link-specificity.md](step-3-link-specificity.md) | Whole-file → narrow symbol links |
| [step-4-leading-paragraphs.md](step-4-leading-paragraphs.md) | Leading-paragraph rule |
| [step-5-navigation.md](step-5-navigation.md) | Navigation reachability |
| [step-6-validation.md](step-6-validation.md) | `lat check` / aggregate check evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, file/symbol-level proposals |
| [verification.md](verification.md) | Reproducible validation commands and blockers |

## Verdict

**Partial.** The graph resolves cleanly (`lat check` passed) and 52 of 99 prompt-cited anchor symbols carry an adjacent `@lat:`, but several named lifecycle anchors (`snapshot`, `orchestrateSeason`, `assertSameSystemSet`, `evaluateValidityGates`, `canonicalToolCode`) have no adjacent backlink, 185 whole-file `[[src/…]]` links include prose that names a specific symbol, and the aggregate `bun run check` could not be executed because `bun` is not installed. No earlier audit folder was trusted as evidence.
