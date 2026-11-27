# Self-descriptive naming — analysis-only audit

Read-only naming refactor audit of current source (2026-11-27). No identifier was renamed; every proposed rename is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior TypeScript engineer doing a behavior-preserving, module-at-a-time rename with complete call-site, barrel, test-import and `lat.md` link updates. Grounding docs read first: `lat.md/glossary.md`, `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `README.md`, `CONTRIBUTING.md`, plus the rest of the non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-flag-vague-names.md](step-1-flag-vague-names.md) | Flag vague names |
| [step-2-name-by-role-and-unit.md](step-2-name-by-role-and-unit.md) | Name by role and unit |
| [step-3-name-booleans-as-predicates.md](step-3-name-booleans-as-predicates.md) | Name booleans as predicates |
| [step-4-name-functions-by-effect.md](step-4-name-functions-by-effect.md) | Name functions by effect |
| [step-5-complete-the-rename.md](step-5-complete-the-rename.md) | Complete the rename across call sites, barrels, links |
| [step-6-validation.md](step-6-validation.md) | `bun run types/lint/check`, `lat check`, golden/reference evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked renames with file/symbol detail |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Low–medium readability gains, no behavior change required.** The prompt's named effect/predicate functions (`scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `navSnapshot`, `isSuccessfulEnvelope`, `isFailedEnvelope`) are already well named and must not be renamed. Real candidates are local flags and shorthand (`envelope.ok`, `coopOpportunityRelevance(active)`, `catalogFingerprint.info`, 39 `result`/`data`/`value` locals in `dispatcher.ts`), all internal to their modules.
