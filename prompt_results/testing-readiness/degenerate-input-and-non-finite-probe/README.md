# Degenerate-input and non-finite probe - testing-readiness record

Prompt: `prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md`.

Lens: zero-acre fields, empty herds, zero divisors and extreme safe integers must fail closed with specific codes, never produce `NaN`/`Infinity` or a poisoned canonical hash. Persona: an agent probing numeric edges on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Non-finite and unsafe integers are refused before hashing, money constructors and allocators validate, and degenerate herd/acre inputs are guarded by early returns or explicit `RangeError`s. The only mismatch is a doc claim that canonical JSON rejects `-0`, while the code normalizes it to `0`.

## Documents

| # | Numeric edge | Document | Headline |
|---|---|---|---|
| 1 | Canonical hash and money | [01-canonical-and-money-guards.md](01-canonical-and-money-guards.md) | NaN/Infinity/unsafe throw; -0 normalizes; zero-weight allocation throws. |
| 2 | Degenerate domain inputs | [02-degenerate-domain-inputs.md](02-degenerate-domain-inputs.md) | Zero head returns early; non-positive acres throw before division. |
| 3 | Score integrity | [03-score-integrity.md](03-score-integrity.md) | NAV reconciles and stays finite; invariants gate the commit. |

## Evidence labels

- **runtime-probed** - a `bun -e` probe of `canonicalHash`, `moneyFromCents`, `assertSafeInteger`, `roundHalfEvenRatio` and `allocateMoney` (results in 01).
- **source-verified** - `src/farmbench/core/canonical.ts`, `core/money.ts`, `engine/livestock-value.ts`, `engine/housing-grazing.ts`, `engine/livestock-growth.ts`, `engine/state/invariants.ts`, `engine/scoring.ts`.

See [findings-and-fixes.md](findings-and-fixes.md).
