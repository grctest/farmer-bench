# Stage 8 - Evidence and settlement

Does a fixed-seed year plus the lender harnesses show blocked sales and cash-moving remedies, or are they advisory-only?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Lien guard end-to-end spec | Yes | `tests/unit/engine/p1-lien-covenants.test.ts:25-97` | committed-artifact |
| Covenant inputs can breach | Yes | `tests/unit/engine/p1-lien-covenants.test.ts:99-120` | committed-artifact |
| Collateral receipt spec | Yes | `tests/collateral-receipt.test.ts` | committed-artifact |
| Fixed-seed 365-day probe | Not run | runtime not authorized | - |
| Remedy cash effect | Yes (source) | stage 6/7 | source-verified |

## Per-stage trace

- **Tool/schema**: harnesses call the real dispatcher (`createSession`, `invokeTool`) rather than stubs (`tests/unit/engine/p1-lien-covenants.test.ts:17-20`).
- **Registration/availability**: real registry.
- **Handler**: real handlers.
- **Engine mutation**: pledge -> blocked sale -> payoff -> release -> sale, all through the dispatcher.
- **Scheduler/Night caller**: the covenant check is exercised at the input level, not through a full Night.
- **Persisted state/invariants**: real session state.
- **Observation/alert**: error codes asserted.
- **Ledger/NAV**: the committed specs do not assert the waiver-fee cash delta; that is source-verified only.
- **Source symbol**: `tests/unit/engine/p1-lien-covenants.test.ts`.
- **Evidence class**: committed-artifact + source-verified.

## What works

The blocking half is proven end-to-end by committed specs. The cash-moving half is proven by source (balanced posting + cash re-derivation + rate read-back), not by a committed assertion.

## What is broken or missing

- No fixed-seed full-year probe (runtime not authorized).
- No committed assertion that a waiver fee actually changes cash, nor that the marker clears on release (F14-1).

## Fix

- Add a spec: breach once, run `covenantsNight`, assert `finance.cashCents` dropped by `WAIVER_REQUEST_FEE_CENTS * breaches` and a `Covenant waiver request` ledger entry exists.
- Add a spec: after `release_lien`, assert `covenantInputsFromState(...).collateralSoldWithoutConsent === false` once F14-1 is fixed.
