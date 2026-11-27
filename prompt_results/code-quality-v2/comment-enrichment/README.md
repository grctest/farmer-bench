# Comment enrichment — analysis-only audit

Read-only, source-first audit of documentation comments against FarmBench's Purpose/Owner/Sync bar (`CONTRIBUTING.md:34-52`). Audited 2026-11-27; no repository file was edited. Every proposed rewrite is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer doing a documentation-only refactor — JSDoc only, no behavior, exported-name or value changes. Grounding docs read first: `CONTRIBUTING.md`, `lat.md/design-decisions.md`, `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/invariants.md`, `README.md`, plus the full non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-detect-restatements.md](step-1-detect-restatements.md) | Detect comments that merely paraphrase the symbol name |
| [step-2-enrich-in-place.md](step-2-enrich-in-place.md) | Proposed in-place Purpose/Owner/Sync rewrites |
| [step-3-preserve-coverage.md](step-3-preserve-coverage.md) | Never delete a comment; preserve ~100% coverage |
| [step-4-domain-specificity.md](step-4-domain-specificity.md) | Units and calibrated/provisional status in Sync |
| [step-5-backlinks-intact.md](step-5-backlinks-intact.md) | Keep `// @lat:` adjacent and unchanged |
| [step-6-validation.md](step-6-validation.md) | `bun run check` / `lat check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked rewrites with file/symbol detail |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Needs targeted enrichment.** `lat check`, `tsc --noEmit` and Biome pass, and the prompt's five named anchor comments are already substantive, but an AST scan found **440** comments whose first sentence merely restates the symbol name. No comment should be deleted; all 440 should be enriched in place.
