# Degenerate-input and non-finite probe - testing-readiness record

Prompt: `prompts/testing_prompts/57-degenerate-input-and-non-finite-probe.md`.

Lens: zero-acre fields, empty herds, zero divisors and extreme safe integers
must fail closed with specific codes and never poison the canonical hash.
Persona: an agent probing numeric edges on fixed seed `1`; no live model
provider was invoked.

**Verdict: PASS WITH NOTES.** `canonicalHash` refuses `NaN`, `Infinity` and
unsafe integers before hashing; money constructors and allocators validate;
zero-acre fields are skipped by the NAV soil bucket; an empty herd is a no-op;
and a rejected tool call leaves holding/forced NAV byte-identical. Two soft
spots remain: `growingCropValueCents` produces `NaN` on a 0/0 GDD stand (the
zone-NAV path propagates it until the NAV fold throws a generic `RangeError`),
and the shared fallback argument
vocabulary accepts unsafe-integer or fractional money arguments at the schema
boundary, relying on each handler to reject them.

**Technical result:** no non-finite value reached committed state or a
published score in any probe. The canonical hash is a hard backstop.

**Economic result:** NAV stayed `22,511,000c` holding / `17,592,600c` forced
before and after a rejected planting call; no score drift.

## Documents

| # | Numeric edge | Document | Headline |
|---|---|---|---|
| 1 | Canonical hash and money | [01-canonical-and-money-guards.md](01-canonical-and-money-guards.md) | Non-finite/unsafe throw; `-0` normalizes; zero-weight allocation throws. |
| 2 | Degenerate domain inputs | [02-degenerate-domain-inputs.md](02-degenerate-domain-inputs.md) | Zero acres/head guarded; one 0/0 GDD path yields NaN. |
| 3 | Score integrity | [03-score-integrity.md](03-score-integrity.md) | NAV reconciles and stays finite; invariants gate the commit. |

## Evidence labels

- **runtime-probed** - `/tmp/opencode/probe57.ts` (pure helpers + unmodified
  opening state), `/tmp/opencode/probe57-nav.txt` (play CLI NAV before/after a
  rejected call); see [verification.md](verification.md).
- **source-verified** - `src/farmbench/core/canonical.ts`, `core/money.ts`,
  `engine/crop-valuation.ts`, `engine/realism/zone-nav.ts`,
  `engine/livestock-value.ts`, `engine/housing-grazing.ts`,
  `engine/state/invariants.ts`, `engine/scoring.ts`,
  `runner/tool-validation.ts`, `tools/input-schema-fallbacks.ts`,
  `tools/tool-codes.ts`.

See [findings-and-fixes.md](findings-and-fixes.md).
