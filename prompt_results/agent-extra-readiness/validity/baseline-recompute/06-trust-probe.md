# Stage 6 - Trust probe

Supply a favorable NAV/finalHash with no rerun artifact; are they accepted as truth?

## Static probe

| Path | Behaviour |
|---|---|
| `evaluateRecomputedBaselineReleaseGate` (strict) | The supplied NAV/hash are only compared; beatability uses the re-run's measured NAV (`src/farmbench/validity/baselines.ts:265-291,330`). A fabricated favorable row produces an `evidence mismatch` and `pass: false`. **Not trusted.** |
| `evaluateBaselineReleaseGate` (plain) | It reads `input.survivalistNavBySeed[seed]` and compares it to `baseline.navCents` (`:210-237`). With fabricated values it returns `pass: true`. **Trusted.** |
| Live callers of the plain gate | `baselines.ts:281` only (inside the strict gate, with `verifiedNav`), plus tests (`tests/unit/validity/scoring-validity.test.ts:487-495`). No production caller passes raw input. |

So on the production path the probe fails (good), but the plain helper remains a trust-by-design API that is exported from the module (though not from the `ops-validity` barrel, `src/farmbench/public/ops-validity.ts:13-16`).

## What works

- The strict path rejects fabricated evidence, and the test suite covers a fabricated baseline NAV (`tests/unit/validity/recompute.test.ts:251-259`) and a fabricated heuristic NAV (`:263-275`).
- The plain gate is not reachable from a production caller today.

## What is broken or missing for an agent

1. The plain `evaluateBaselineReleaseGate` accepts unverified NAVs; nothing in its type or name warns a future caller.
2. An unavailable heuristic recompute (`recomputeSurvivalistNav: null`) fails closed but is not represented as a structured reason on the gate beyond a failure string (`:308-311`).

## How to fix

- Make `evaluateBaselineReleaseGate` private (not exported) or rename it `evaluateSuppliedBaselineClaims` with a doc warning.
- Add a branded type for "verified NAV" that the plain gate requires.

## Evidence class

Source-verified static probe. Runtime not re-probed.
