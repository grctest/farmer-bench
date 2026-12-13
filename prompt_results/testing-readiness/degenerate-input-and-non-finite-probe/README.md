# Degenerate-input and non-finite probe

Numeric-safety audit: zero-acre fields, empty herds, zero divisors and extreme
safe integers must fail closed with specific codes, never produce `NaN`,
`Infinity` or a poisoned canonical hash.

## Verdict

**Functional with low-severity boundary gaps.** Every load-bearing numeric seam
checked here refuses or neutralises non-finite values: canonical hashing throws
on non-finite/unsafe numbers, money helpers are bigint-exact with explicit zero
guards, NAV validates every bucket as a safe integer, and the post-handler
invariant guard rejects any state-mutating tool result that would poison state.
The gaps are hardening issues: fractional physical quantities are admitted by
the generated JSON schema and only rejected afterwards by the invariant guard,
and two engine divisions rely on indirect guards.

## Evidence setup

- Seed: 1 (as suggested by the brief; runtime not re-probed).
- Ruleset: `realism_v1`. Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No test suite, no check chain, no model provider,
  no app. Every claim is `source-verified`.
- Docs read: `README.md` and the non-test `lat.md/*.md` pages, with
  `core-primitives`, `invariants`, `error-model` and `scoring` as the
  load-bearing ones.

## Numeric edges covered

| Document | Edge | Objective |
| --- | --- | --- |
| [01-zero-acre-harvest.md](01-zero-acre-harvest.md) | zero-area harvest | 1. Zero-acre harvest |
| [02-empty-herd-per-head.md](02-empty-herd-per-head.md) | zero-head cohort | 2. Empty herd |
| [03-unsafe-arguments.md](03-unsafe-arguments.md) | NaN/Infinity/fractional/unsafe args | 3. Unsafe arguments |
| [04-hash-integrity.md](04-hash-integrity.md) | canonical hashing | 4. Hash integrity |
| [05-score-integrity.md](05-score-integrity.md) | NAV and terminal outcome | 5. Score integrity |

## Findings

Critical 0, High 0, Medium 0, Low 3. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
