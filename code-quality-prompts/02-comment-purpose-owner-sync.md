# Code-quality prompt: The comment enricher

You are improving the explanatory quality of FarmBench's documentation comments so each one tells a reader what a symbol is for, who owns it, and what must stay in sync — instead of merely restating its name. The purpose is to make dense domain code self-explanatory at the point of definition without losing the near-100% comment coverage the project depends on.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `CONTRIBUTING.md` — the "Documentation comments" rules: enrich, never delete; Purpose, Owner, Sync.
- `lat.md/design-decisions.md` — the cross-cutting choices (determinism, comparability, immutability, hash order) that comments should reference.
- `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/invariants.md` — the vocabulary owners and validators behind most domain comments.

From these documents first, understand which invariants and sync obligations each domain owns, so an enriched comment carries real information rather than generic filler.

## 2. Adopt the role

Adopt the perspective of a senior engineer doing a documentation-only refactor. You may edit JSDoc and comment blocks in `src/farmbench/` but must not change program behavior, exported names, or values. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the comment loop

Walk the source module by module and upgrade every comment that fails the Purpose/Owner/Sync bar:

1. **Detect restatements** — find comments that only paraphrase the symbol name (for example "The crop key." above `CROP_KEY`) and flag them.
2. **Enrich in place** — rewrite each flagged comment with Purpose (who reads it and what decision it supports), Owner (which module/domain owns the definition and invariants), and Sync (filenames, ordering, units, authority, or ranges that must stay consistent).
3. **Preserve coverage** — never delete a comment to "clean up"; if a comment already carries intent, leave it and move on.
4. **Domain specificity** — for physics, money, units, and rule constants, state the unit and calibrated/provisional status in the Sync line so a reader cannot misuse the value.
5. **Backlinks intact** — keep any existing `// @lat:` line adjacent to the enriched comment and pointing at the same section.
6. **Validation** — run `bun run lint`, `bun run types`, and `lat check` to confirm formatting, types, and backlinks still pass.

## 4. Verify reality against intent in the codebase

Check each enriched comment against the implementation it describes so the Prose does not drift:

- `src/farmbench/core/money.ts#Money`, `src/farmbench/core/units.ts`, `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` — units and frozen literals.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/run-config.ts#parseRulesetId` — fixed ordering and ruleset gating.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/observe.ts#buildObservation` — hash-order obligations.
- `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `src/farmbench/core/errors.ts#ERROR_CODES` — stable code sets.

## 5. Scope guardrails

This is a comment-only refactor. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated. Do not add comments that merely restate control flow, do not edit `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not change calibrated catalog values or golden hashes.

## 6. Deliverables

Create a folder named `code-quality/comment-enrichment/` in the root of the project. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Apply the comment rewrites in place and run `bun run check` plus `lat check`, recording the output as evidence that coverage and backlinks survived the refactor.
