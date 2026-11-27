# Stage 5 — Guard invocation

## Question

Is `assertSafeInteger` the live guard used before values are stored?

## Intended contract

`lat.md/core-primitives.md#Money and rounding:17-24`: money/quantity writes pass through the safe-integer guard.

## Evidence

- **Source-verified:** live callers of `src/farmbench/core/money.ts#assertSafeInteger:22` are `money.ts:18,50-52,87-90,106,112,165`, `core/units.ts#toScaledInteger:191-195` / `#fromScaledInteger:204-205`, `engine/financial-report.ts:186,199,201,215`, `engine/ledger.ts:185-186`, `engine/state/nav.ts:34,55-58`.
- **Source-verified gap:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104` does **not** call `assertSafeInteger`; `assertNonNegative:1344-1358` uses `Number.isSafeInteger(value) || value < 0` directly. So the guard is used at arithmetic sites, while the hub re-implements the check with a different expression.

## Verdict

**Guard is live but not singular.** Finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
