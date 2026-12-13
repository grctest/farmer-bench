# Stage 6 - Residue test: is `residueTestOutcome` exposed and does a failure change a sale?

## What the loop needs

An agent should be able to buy a residue screen, and a failed screen should reject or reprice the lot - with a lawful recovery path so the inventory is not a permanent trap.

## Source trace

- `src/farmbench/engine/food-safety.ts#residueTestOutcome`: seeded draw stabilised by `productId:lotId`; withdrawal risk 0.65, untraceable foreign-matter risk 0.2; failure returns `fineCents = RESIDUE_TEST_FINE_CENTS` (30,000).
- Agent-invocable lab: `src/farmbench/tools/registry/food-safety-residue-lab.ts` `run_residue_test` (fee `RESIDUE_TEST_FEE_CENTS` 1,500, once per lot), `cancel_residue_test`, `clear_honey_residue`.
- Sale surface: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` is reached from `sell_product` (`src/farmbench/tools/registry/markets.ts:1049`) and `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:1018`). On failure (lines 827-919) it returns `RESIDUE_REJECTED`, posts a once-keyed fine to `fines`/`cash`, records a `residue_test` violation and drops `livestock_buyer` standing by 10.
- Persistence: `withPersistedResidueResults` stamps `lot.residueTestResult`; replayed gates return it instead of re-rolling.

## What works

- The tool is exposed, the fee is rule-owned (caller `passed`/`feeCents` args are ignored and echoed), and a failure has real cash, standing and acceptance effects.
- Persisted results make replays idempotent and stop the agent re-rolling the dice.

## What is broken or missing

- **No cure or disposal path for a failed lot (F-15-02).** Nothing clears `residueTestResult`; the only disposal tools are `dispose_contaminated_eggs` (`species-husbandry.ts:113`) and `dispose_expired_finished_good` (`value-added-processing.ts:299`). A failed egg/milk/meat lot is therefore permanently unsaleable and occupies inventory/storage for the rest of the run. The docs' "refused output takes one lawful path" promise (`lat.md/compliance-trade.md`) does not cover residue failures.
- Persisted-before-sale side effect (F-15-05): `sell_product` computes and persists residue results *before* calling `sellLivestockProduct` (`markets.ts:1017-1053`), so a sale that later fails for an unrelated reason (lien, withdrawal) leaves the seeded result stamped on the lot - possibly a failure - with no sale and no fine.

## Fix

Add a paid, once-keyed disposal/reconditioning action for residue-failed lots (mirroring `disposeContaminatedEggs`) and name it as `enablingTool` in the `RESIDUE_REJECTED` payload. In `sell_product`, persist residue results only after the sale path accepts the lot, or roll them back on a non-residue failure.
