# Type-contract hardening — code-quality audit (analysis only)

This folder audits FarmBench's compile-time type contracts against the strictness
model documented in `lat.md/design-decisions.md#Compile-time strictness`,
`lat.md/testing.md#Type-level contracts`, `lat.md/error-model.md`,
`lat.md/public-api.md`, and `lat.md/core-primitives.md`. It traces the six-step
hardening loop from `code-quality-prompts/10-type-contract-hardening.md` and
proposes exact, symbol-level type changes.

**This is a READ-ONLY audit.** No source file, test, config (including
`tsconfig.json`), `lat.md/`, README, CONTRIBUTING, plan, deferred, or generated
file was changed — not one line. Every instruction in the spec that says
"replace", "add", "narrow", "rewrite", or "apply" is recorded as a **PROPOSED**
change in [findings-and-fixes.md](findings-and-fixes.md), with file path, symbol,
current unsafe construct, concrete replacement, and evidence. Implementation is
a separate, explicit follow-up request from the operator.

## Scope and method

- Read the non-test design docs first, per spec section 1: the highlighted
  `lat.md` files plus the full set of non-test `lat.md/*.md`; `plans/`,
  `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**` were excluded. Also read
  `README.md`, `CONTRIBUTING.md`, and `tsconfig.json`.
- Verified every section-4 authority against source: `errorMessage` /
  `HarnessFault` / `harnessFaultFrom` (`core/errors.ts`), `ToolEnvelope` /
  `isSuccessfulEnvelope` / `isFailedEnvelope` (`runner/dispatcher.ts`),
  `ToolResultCode` / `requireToolResultCode` (`tools/tool-codes.ts`),
  `TickSystemContext` (`engine/tick.ts`), and `FinanceNightContext`
  (`engine/finance/night-context.ts`).
- Scanned all of `src/`, `tests/`, and `scripts/` for `any`, `!` non-null
  assertions, `as` casts, and `@ts-ignore` / `@ts-expect-error`. Counts and
  representative sites are in [step-1-find-escapes.md](step-1-find-escapes.md).
- Audited test-suite `Compile-time type contracts` coverage and the pinned exact
  contracts for branded/frozen primitives in
  [step-5-add-type-guards.md](step-5-add-type-guards.md).
- Ran read-only validation: `bun run types`, `bun run lint`, `bun test`, plus a
  focused type-contract test subset. No model provider or seed-dependent CLI
  command was invoked. See [step-6-validation.md](step-6-validation.md) for
  captured output.

## Verdict

**The codebase is already strongly typed at the `any` / suppression level, but
the "single audited seam" conventions in the design docs are only partly
honored in code.** There are zero `any` type usages, zero non-null assertions,
and zero `@ts-ignore` in `src/`; `tsconfig.json` enables the full strict stack.
However, the audit found three concentrations of real risk:

1. **Five caught-value casts** `(error as Error).message` in tool handlers can
   yield `undefined` in an envelope when a non-`Error` is thrown — exactly the
   runtime failure mode `errorMessage` exists to prevent. A further **34 inline
   duplications** of the `errorMessage` ternary bypass the single audited
   conversion.
2. **Narrowing-by-boolean instead of by type predicate** at `requireToolResultCode`
   (`tool-codes.ts:529-534`) and the `envelope()` factory
   (`dispatcher.ts:587-619`), both of which end in an `as` cast despite the
   project offering closed unions and helper predicates.
3. **Incomplete compile-time contract coverage**: 98 unit test files (of 462)
   lack a `Compile-time type contracts` block, 14 of them still import
   `expect-type`, and `TickSystemContext.seed?: unknown` forces ~27 call sites
   to repeat the same `typeof seed === 'string'` narrowing.

Baseline validation: `bun run types` **PASS**; `bun run lint` **PASS** (295
warnings, 0 errors); a focused 5-file type-contract test subset **PASS**
(36 pass / 0 fail). The full `bun test` run is unreliable in this environment
(one run hit test-level timeouts and a cross-process RNG spawn failure; a rerun
crashed Bun itself), and the `lat` CLI is not installed, so `lat check` could not
be executed. These are environmental, not type-contract, failures.

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Find escapes | [step-1-find-escapes.md](step-1-find-escapes.md) | No `any`/`!`/`@ts-ignore` in src; 1 intentional `@ts-expect-error` in tests; casts concentrate in caught values, open bags, and fixtures. |
| 2. Classify the seam | [step-2-classify-seam.md](step-2-classify-seam.md) | Closed-context fields typed `unknown` and open-bag double-casts are the main seam mismatches. |
| 3. Normalize unknowns | [step-3-normalize-unknowns.md](step-3-normalize-unknowns.md) | 5 `(error as Error).message` + 34 inline `errorMessage` duplicates are the highest-risk escapes. |
| 4. Narrow unions | [step-4-narrow-unions.md](step-4-narrow-unions.md) | `requireToolResultCode` and `envelope()` end in casts despite available discriminant/predicate narrowing. |
| 5. Add type guards | [step-5-add-type-guards.md](step-5-add-type-guards.md) | 364/462 test files have contract blocks; 98 do not, 14 of which use `expect-type` without the canonical top-level block. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | types PASS; lint PASS with warnings; focused tests PASS; full test + `lat check` blocked by environment. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-14 with exact file/symbol PROPOSED replacements and evidence. |

## Cross-cutting facts (source-verified)

- `tsconfig.json:8-23` enables `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`,
  `noUnusedLocals`, `noUnusedParameters`, `noPropertyAccessFromIndexSignature`,
  `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, and `erasableSyntaxOnly`.
  `include` covers `src/**/*.ts`, `tests/**/*.ts`, and `scripts/**/*.ts`.
- `errorMessage` (`core/errors.ts:171-173`) is documented as "the single audited
  `unknown`-to-`string` conversion" (`:165-170`); `harnessFaultFrom` (`:176-187`)
  and `classifyToolError` (`tool-codes.ts:576-590`) are its intended consumers.
- `ToolEnvelope` (`dispatcher.ts:339-343`) discriminates on `ok`; the documented
  predicates `isSuccessfulEnvelope` / `isFailedEnvelope` (`:346-357`) narrow it.
- `ToolResultCode` (`tool-codes.ts:47-51`) is a closed union; `requireToolResultCode`
  (`:529-534`) validates with boolean `isKnownToolCode` then casts
  (`return code as ToolResultCode;`).
- `TickSystemContext` (`engine/tick.ts:41-45`) is `Readonly<Record<string,
  unknown>>` with named `completedClock` and `seed?: unknown`;
  `FinanceNightContext` (`engine/finance/night-context.ts:18-28`) is a fully
  closed interface with named fields only.
- `Money` is `number & { readonly [moneyBrand]: 'Money' }` (`core/money.ts:9-10`)
  and is pinned exactly in `tests/unit/core/money.test.ts:73`;
  `DAYS_PER_CROP_YEAR = 365` is pinned as the literal `<365>` in
  `tests/unit/core/calendar.test.ts:100`.

## Deliverable rule reminder

Documentation only. Do **not** apply `findings-and-fixes.md` to source without a
separate operator request. All "fixes" are proposals, not edits.
