# Code-quality prompt: The self-descriptive namer

You are improving FarmBench's readability by renaming identifiers so that functions, variables, and booleans state their intent without a comment. The purpose is to let a reader follow dense simulation and tool code by name alone, reducing the chance that a well-behaved variable is misused because its name hid its meaning.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/glossary.md` — the shared vocabulary that names should follow.
- `lat.md/core-primitives.md`, `lat.md/error-model.md` — money, units, calendar, and error-code naming conventions.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — tool names and result-code meanings a reader depends on.

From these documents first, learn the project's established vocabulary so renaming aligns with domain language instead of inventing a second dialect.

## 2. Adopt the role

Adopt the perspective of a senior TypeScript engineer doing a behavior-preserving rename refactor across a module at a time. Renames must be complete (all call sites, exports, and `lat.md` links updated) and must not change runtime values or public API names without a deliberate, documented decision. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the naming loop

Work module by module and make names carry their meaning:

1. **Flag vague names** — find single letters, abbreviations, `data`, `info`, `value`, `flag`, `temp`, and `result`-style names whose role is not obvious at the declaration.
2. **Name by role and unit** — rename to domain-precise terms that include units or scope where relevant (`moisturePct`, `deliveryWindowDays`, `navCents`) and follow the glossary.
3. **Name booleans as predicates** — convert `enabled`-style flags into `is*`/`has*`/`can*` names or extract a well-named predicate helper so conditions read as sentences.
4. **Name functions by effect** — ensure a function name states what it returns or mutates (`scoreFarmRun`, `assertLedgerBalanced`), not how it does it.
5. **Complete the rename** — update every call site, exported barrel, test import, and `lat.md` wiki link; keep `// @lat:` backlinks pointing to the same section.
6. **Validation** — run `bun run types`, `bun run lint`, `bun run check`, and `lat check`; confirm golden hashes and the reference year are unchanged.

## 4. Verify reality against intent in the codebase

Check renames against real responsibilities so a new name does not overstate or narrow the symbol's job:

- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — effect-named functions.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/facade.ts#navSnapshot` — observation and cached-read names.
- `src/farmbench/runner/dispatcher.ts#isSuccessfulEnvelope`, `#isFailedEnvelope` — predicate naming.
- `src/farmbench/core/money.ts#Money`, `src/farmbench/core/units.ts` — unit-bearing value names.

## 5. Scope guardrails

This is a naming refactor, not a rewrite. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not rename public API exports without updating `src/farmbench/api-manifest.json` and `lat.md/` references together.

## 6. Deliverables

Create a folder named `code-quality/self-descriptive-naming/` in the root of the project. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Apply the renames in place and record `bun run check`, `lat check`, golden, and reference-year output as evidence that behavior is unchanged.
