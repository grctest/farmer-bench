# Residue test

## Scope

Invoke the residue screen through its public surfaces (`run_residue_test`, and `residueTestAcrossLots` inside the livestock sale path); does a failure reject or reprice the lot?

## Source chain (`source-verified`)

Public surfaces:

- `run_residue_test` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:189`) charges `RESIDUE_TEST_FEE_CENTS = 1_500`, persists `residueTestResult` on the lot via `withPersistedResidueResults` / `withResidueRetestResult`, and posts `RESIDUE_TEST_FINE_CENTS = 30_000` when the draw fails.
- `dispose_residue_failed_lot` (line 519) writes a failed lot off at book value.
- `get_residue_status` (`src/farmbench/tools/registry/quotes.ts:856`) previews `residueTestAcrossLots` without charging.
- Sale-side: `sell_product` calls `residueTestAcrossLots` (`markets.ts:1514`) and `sellLivestockProduct` (the engine handler, `registry-livestock-sales.ts:890`) calls it again and returns `RESIDUE_REJECTED`, posts the fine once, and docks `livestock_buyer` standing by 10.
- `sell_spot` for grain never calls `residueTestOutcome` / `residueTestAcrossLots`; grain is not in `RESIDUE_TESTED_PRODUCTS`.

Why a lawful failure is hard to reach:

1. `residueTestOutcome` (`food-safety.ts:252`) has only two nonzero failure risks: `WITHDRAWAL_RESIDUE_RISK = 0.65` when `withdrawalActive`, and `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.20` when `traceable === false`. Baseline risks are 0.
2. `run_residue_test` calls `residueLabGate` first (`food-safety-residue-lab.ts:51`), which returns `WITHDRAWAL_ACTIVE` for any lot whose source herd is in withdrawal — and then calls `residueTestOutcome` with `withdrawalActive: false` hardcoded (line 279). So a lawful screen is always 0 risk.
3. The only remaining failure source is `traceable: false` (20% foreign matter), but `sell_product` refuses untraceable lots with `TRACEABILITY_INCOMPLETE` before the residue gate is reached (`registry-livestock-sales.ts:848-858`).

## Runtime probe (seed 1) — `runtime-probed`

| Call | Result |
|---|---|
| `run_residue_test` on corn lot | `VALIDATION_ERROR`, `{productId:"corn", reason:"product is not residue-tested"}` |
| `run_residue_test` on traceable clean milk/eggs | `OK`, `passed: true`, `feeCents: 1500`, `feePosted: true`, cash −1,500 |
| `run_residue_test` on eggs from a herd with active withdrawal | `WITHDRAWAL_ACTIVE`, ticksRemaining 98 / daysRemaining 25, `feePosted: false` |
| `run_residue_test` on untraceable `UNT-MILK-4` (`foreign-matter`) | `OK`, `passed: false`, `reason: "FOREIGN_MATTER"`, `fineCents: 30000`, cash delta −31,500 |
| `sell_product` after that persisted failure | `TRACEABILITY_INCOMPLETE` (blocked before residue gate) |
| `dispose_residue_failed_lot` on the failed lot | `OK`, `writtenOffCents: 5000` |

`runDetectionSweep` with `violationKind: 'spray_label'` (no relation to residue) confirms the inspection lottery machinery is live in the same Night pass, but no clean residue-rejection sale path was reachable.

## Verdict for this stage

**The residue lab fee and persistence work; the residue *failure* path is effectively dead for lawful saleable lots.**

- A failing screen can only be created for an untraceable lot, which is already unsellable for the same residue-tested products.
- The 30,000 c fine, `RESIDUE_REJECTED` rejection and buyer-standing −10 in `sellLivestockProduct` are therefore unreachable through normal play for a traceable lot; they only fire for an old save that already carries a persisted failed result.
- Grain has no residue screening at all (by design — `RESIDUE_TESTED_PRODUCTS` excludes crops).

## Suggested fix

- Let a traceable lot's screen be able to fail: either (a) compute `withdrawalActive` from persisted herd state inside `run_residue_test` so a treatment-then-test case can fail instead of short-circuiting to `WITHDRAWAL_ACTIVE`, or (b) add a persisted lot contamination field (e.g. `residueRiskPct` stamped by off-label/spray-withdrawal events) that `residueTestOutcome` consumes.
- Do not hardcode `withdrawalActive: false` in `run_residue_test` (`food-safety-residue-lab.ts:279`).
- Add a regression test: a traceable product lot with a nonzero residue risk must be able to produce `RESIDUE_REJECTED` at `sell_product` and post the once-keyed fine.
