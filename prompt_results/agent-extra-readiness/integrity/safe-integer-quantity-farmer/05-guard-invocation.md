# Stage 5 — Guard invocation

## Question

Is `assertSafeInteger` the live guard used before values are stored?

## Intended contract (docs)

`lat.md/core-primitives.md#Money and rounding` (lines 15–17): `moneyFromCents` and `assertSafeInteger` "guard ranges", with `roundHalfEvenRatio`/`applyRatioHalfEven`/`allocateMoney` keeping splits exact. `lat.md/invariants.md#Invariant hub` (lines 9–11) describes a fail-fast non-negative safe-integer sweep. The audit prompt (§4) asks explicitly for `assertSafeInteger`'s live callers and whether it is invoked on every quantity and money write.

## What works

- `assertSafeInteger` is correct for what it checks: `src/farmbench/core/money.ts#assertSafeInteger:14-19` throws `RangeError` on non-safe-integers and preserves zero. Seed-1 probe: `rejectsFractional: true`.
- It is genuinely live on several money paths: `money.ts#moneyFromCents:10`, `#addSafeIntegers:22-30`, `#applyRatioHalfEven:58-76`, `#allocateMoney:79-138`, `#formatCents:141-148`; `core/units.ts#toScaledInteger/#fromScaledInteger:180-205`; `engine/financial-report.ts#...:186,199,201,215`; `engine/ledger.ts:166-167`; `engine/state/nav.ts:34,55-58`. A whole-tree caller scan found exactly these six `src/` files plus the `public/core.ts` re-export.
- Rejected values fail loudly (RangeError), matching "fail fast" for the paths that use it.

## What is broken or missing for an AI agent

- **It is not the pre-write guard on most quantity/money writes.** Caller scan: only `financial-report.ts`, `ledger.ts`, and `state/nav.ts` use it outside core; the hub `assertNonNegative` and the sale/contract tools use `Number.isSafeInteger`/`Number.isFinite` directly. So the answer to prompt §4 ("invoked on every quantity and money write, or only some?") is **only some** — notably absent from `sellSpotLot` (the F1 defect), `signForwardContract`, `sellBulkLot` (which inlines its own check), and the per-acre application-record path.
- **It does not enforce the "non-negative" half of the lens.** Seed-1 probe: `assertSafeInteger(-5, 'x') === -5`, i.e. `acceptsNegative: true`. Its docstring says it "validates integer cents" (signed money is legitimate), so callers expecting a non-negative guard would be wrong.
- **The documented helper `toScaledInteger` — the one place `assertSafeInteger` is applied to converted quantities — has no production caller** (see stage 2), so `assertSafeInteger` never reaches a t/cwt→kg conversion in a real run.
- The hub's non-negative sweep is the actual enforcement point for inventory quantities (`invariants.ts#assertNonNegative:853-979`), but it runs *after* a mutation during `runTick`, not *before* the write — which is why the F1 fractional sale is accepted and only crashes on the following tick.

## Fix

1. Choose one contract and make it real: either (a) call `assertSafeInteger` at every quantity write boundary and add `assertNonNegativeSafeInteger` for non-negative fields, or (b) keep the hub as the single enforcement point and correct `lat.md/core-primitives.md#Money and rounding` to say `assertSafeInteger` is a money/reporting utility, not the universal pre-write guard.
2. Concretely wire it into F1 (`markets.ts#assertSaleAmounts`), F4 (`compliance.ts:59`), and F5 (`marketing-contracts.ts:183`) so the named guard is live on the exact paths the audit probed.
3. Add `Number.isSafeInteger(quantity) && quantity >= 0` assertions in the dispatcher's tool-result validation for quantity-bearing results, so a bad value cannot sit in session state between commits.

## Evidence citations

`src/farmbench/core/money.ts#assertSafeInteger:14-19`, `#moneyFromCents:9-11`; `src/farmbench/core/units.ts#toScaledInteger:180-191`; `src/farmbench/engine/state/invariants.ts#assertNonNegative:853-979`; whole-tree caller scan (`financial-report.ts:186,199,201,215`; `ledger.ts:166-167`; `nav.ts:34,55-58`); probe `main.ts` (`helperSemantics.assertSafeInteger`).
