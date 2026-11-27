# Type-contract hardening — analysis-only audit (v2)

Read-only code-quality audit of FarmBench's compile-time type contracts against
`code-quality-prompts/10-type-contract-hardening.md`, grounded in the current
source under `src/`, `tests/`, and the non-test `lat.md/` design docs.

**This folder is analysis output only.** No repository file outside this folder
was created, edited, renamed, or deleted. Every proposed change is described as
text in [`findings-and-fixes.md`](findings-and-fixes.md) for a later, separate
implementation request. No `bun`, test, type-check, lint, benchmark, coverage,
or other command-based validation was run (operator instruction); see
[`step-6-validation.md`](step-6-validation.md).

## Deliverables

| File | Contents |
|---|---|
| [`step-1-find-escapes.md`](step-1-find-escapes.md) | Scan for `any`, non-null assertions, `as` casts, `@ts-ignore`/`@ts-expect-error` |
| [`step-2-classify-seam.md`](step-2-classify-seam.md) | Open bags (bracket access + guards) vs closed key sets (named fields) |
| [`step-3-normalize-unknowns.md`](step-3-normalize-unknowns.md) | Caught-value normalization via `errorMessage` |
| [`step-4-narrow-unions.md`](step-4-narrow-unions.md) | Tool-envelope and result-code narrowing |
| [`step-5-add-type-guards.md`](step-5-add-type-guards.md) | `Compile-time type contracts` blocks and exact primitive pins |
| [`step-6-validation.md`](step-6-validation.md) | Validation intent and why execution was skipped |
| [`findings-and-fixes.md`](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes, evidence |

## Grounding documents read

- `tsconfig.json` — strict flags (`strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, etc.).
- `README.md`, `CONTRIBUTING.md` — gate chain and documentation conventions.
- `lat.md/design-decisions.md` § Compile-time strictness.
- `lat.md/testing.md` § Type-level contracts.
- `lat.md/public-api.md` § Tool envelopes.
- `lat.md/error-model.md` § Tool result codes / Harness faults.
- `lat.md/core-primitives.md` § Money, units, calendar, numerics.

## Headline result

The high-severity runtime hazard the prompt targets (a caught non-`Error`
becoming `undefined` in a public envelope) is **fixed** in current source. The
remaining gaps are mostly contract-coverage and cast-hygiene drift:

- **High** — 34 inline reimplementations of the "single audited" `errorMessage`
  extraction; 156 of 522 test files lack a top-level contract block.
- **Medium** — field-level casts in the tool-envelope factory; test-side
  non-null assertions/fixture double-casts; open-bag and `Record` casts without
  a shared guard.
- **Low** — redundant literal/key casts.
- **Info** — zero `any`, zero `@ts-ignore`, typed `isKnownToolCode` predicate,
  `TickSystemContext.seed: string`, and exact primitive pins are all present and
  must be preserved.

Prior audit output under `code-quality/type-contract-hardening/` was consulted
only as a light cross-check; every finding here was re-verified against current
source. Several prior findings are confirmed fixed (see `findings-and-fixes.md`
§ "Verified-fixed controls").
