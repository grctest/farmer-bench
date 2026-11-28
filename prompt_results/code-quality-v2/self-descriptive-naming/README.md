# Self-descriptive naming — read-only audit (re-run 2026-11-28)

Re-run of the naming refactor audit against current source. No identifier was renamed; every proposed rename is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior TypeScript engineer doing a behavior-preserving, module-at-a-time rename with complete call-site, barrel, test-import and `lat.md` link updates. Grounding docs read first: `lat.md/glossary.md`, `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `README.md`, `CONTRIBUTING.md`, plus the full non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-flag-vague-names.md](step-1-flag-vague-names.md) | Flag vague names |
| [step-2-name-by-role-and-unit.md](step-2-name-by-role-and-unit.md) | Name by role and unit |
| [step-3-name-booleans-as-predicates.md](step-3-name-booleans-as-predicates.md) | Name booleans as predicates |
| [step-4-name-functions-by-effect.md](step-4-name-functions-by-effect.md) | Name functions by effect |
| [step-5-complete-the-rename.md](step-5-complete-the-rename.md) | Complete the rename across call sites/barrels/links |
| [step-6-validation.md](step-6-validation.md) | `types` / `lint` / `check` / golden evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked renames + resolved items |
| [validation-evidence.md](validation-evidence.md) | Command outputs |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Renames not landed; four local candidates remain.** Every prompt-named effect/predicate function is already well named and must not be touched. The real candidates — `envelope(ok)`, `coopOpportunityRelevance(active)`, `catalogFingerprint` local `info`, and generic dispatcher locals — are unchanged from the prior audit and are internal to their modules. [source-verified]

## Evidence labels

- **[source-verified]** — direct read of `src/` and `lat.md/` on 2026-11-28.
- **[runtime-probed]** — `tsc --noEmit`, `biome check`, `lat check`, golden/reference artifacts inspected.
- **[committed-artifact]** — `src/farmbench/api-manifest.json`, `lat.md/code-quality-improvements.md`.

## Blockers

`bun` not installed → `bun run types`, `bun run lint`, `bun run check`, golden and reference-year checks not executed. Fixed seed `--seed 1`; no live model provider.
