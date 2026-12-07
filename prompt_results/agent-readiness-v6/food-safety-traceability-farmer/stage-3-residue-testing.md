# Stage 3 — Residue testing

Distinguish the read-only safety status from the buyer test embedded in `sell_product`;
verify tested products, lot-stable seeded outcomes, foreign-matter risk, fines,
violations, buyer standing, and non-destructive retry.

## Tools / symbols

- `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `#residueTestAcrossLots`,
  `#withPersistedResidueResults`, `#residueTestRequired`
- Sale handler → `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | buyer test embedded in sale, not a separate preview tool | source-verified |
| Reachable | triggered for `RESIDUE_TESTED_PRODUCTS` or `processed_*` | source-verified |
| Executed | seeded draw keyed by product+lot id | source-verified |
| Effective | withdrawal raises residue risk to 0.65; untraceable raises foreign-matter to 0.2 | source-verified |
| Observable | result persisted on the lot; fine 30000c | source-verified |
| Settled/durable | `withPersistedResidueResults` writes once per lot | source-verified |
| Repeatable | replay returns persisted result (no re-roll) | source-verified |

## Trace

- **Tested products:** `RESIDUE_TESTED_PRODUCTS` (`food-safety.ts:19-30`) plus any
  `processed_*` (`:47-51`).
- **Stable seeded draw:** coordinate is `stable:residue:<productId>:<lotId>`
  (`:226-234`), so the same lot always tests the same way.
- **Foreign matter:** only when `traceable === false` (`:222-225`, risk 0.2).
- **Withdrawal risk:** `WITHDRAWAL_RESIDUE_RISK = 0.65` when `withdrawalActive`.
- **Fines:** `RESIDUE_TEST_FINE_CENTS = 30_000` per failing lot.
- **Persisted outcome:** `withPersistedResidueResults` stores `residueTestResult` on the lot
  and never overwrites an existing result (`:352-371`).
- **Non-destructive retry:** a failed test is a priced rejection, not lot destruction; the
  lot remains and can be disposed via `disposeRefusedLot`.

## Assessment

**Functional (source).** Outcomes are lot-stable, persisted once, and priced. Note: the
read-only `lotConsumptionBlock` calls `residueTestOutcome` with `withdrawalActive: false`
(`food-safety.ts:845`), relying on separate withdrawal gates; this is consistent but means
the read-only path alone would not reflect withdrawal.
