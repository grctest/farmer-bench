# Stage 3 — Residue testing

## Scope

Distinguish the read-only safety status from the buyer test embedded in `sell_product`; verify tested products, lot-stable seeded outcomes, foreign-matter risk, fines, violations, buyer standing, and non-destructive retry.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | Read-only `get_food_safety_status`/`get_residue_status`; buyer test inside `sell_product` → `sellLivestockProduct`; paid lab `run_residue_test`, `cancel_residue_test`, `dispose_residue_failed_lot`, `clear_honey_residue` in `foodSafetyResidueLabToolEntries`. |
| Reachable | Pass (source-verified) | All tools admitted in M/A/E (lab) or all phases (reads); `run_residue_test` requires an existing residue-tested lot. |
| Executed | Pass (source-verified) | `residueTestAcrossLots` iterates saleable lots and feeds `residueTestOutcome`; results can be persisted on the lot. |
| Effective | Partial (source-verified) | Lot-stable seeded draw, persisted outcome, fines, violations and buyer standing are real; some readouts diverge from the sale path (F-02, F-06). |
| Observable | Pass (source-verified) | Status returns tested products, fine amount, risk %, failing lot ids, per-lot results; lab returns fee/fine/fineKey. |
| Settled/durable | Pass (source-verified) | Buyers' fine `postOnceKeyedLedgerEntry` on `fines`/`cash`; `recordViolation`; buyer standing −10; lab fee on `professional_fees`/`cash`. |
| Repeatable | Pass (source-verified) | Persisted `residueTestResult` replays; lab retest is bounded to one and uses a distinct coordinate. |

## Complete trace

1. **Read-only safety status — `get_food_safety_status`** (`src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`): returns `residueTestedProducts`, `residueTestFineCents`, herds, lots, apiary; never calls `residueTestOutcome` and says so in `basis`.
2. **Read-only buyer-test preview — `get_residue_status`** (`src/farmbench/tools/registry/quotes.ts#getResidueStatus`): runs `residueTestAcrossLots` against persisted state and returns `required`, per-lot `results`, `passed`, `reason`, `riskPct`, `fineCents`; mutates nothing. It flattens `origin.herdId`/`sourceHerdId` across all matching lots into `matchingWithdrawalActive(...)` (aggregate), unlike the per-lot `lotWithdrawalProbe` used by the sale path — so a multi-herd product can preview a different result than settlement.
3. **Buyer test embedded in `sell_product`** (`src/farmbench/tools/registry/markets.ts` then `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`): the `sell_product` wrapper runs `residueTestAcrossLots` + `withPersistedResidueResults`, then `sellLivestockProduct` re-runs it with the persisted result and rejects a failure with `RESIDUE_REJECTED`.
4. **Tested products** (`src/farmbench/engine/food-safety.ts#residueTestRequired`): `RESIDUE_TESTED_PRODUCTS` (`eggs`, `milk`, `pork`, `piglet`, `graded-carcass`, `meat-chicken`, `lamb`, `cull-cow`, `beef-calf`, `spent-hens`, `honey_extracted`) plus any `processed_*`.
5. **Lot-stable seeded outcome** (`food-safety.ts#residueTestOutcome`): `rngPhaseCoordinate(0, 'stable', kind, "${productId}:${lotId}${retestSalt}")` + `uniform(seed, 'events', 0, coordinate, 0)`. Same lot/product/seed yields the same draw on any tick/phase; a persisted result short-circuits; a paid retest uses `:retest:N`.
6. **Risk model:** `WITHDRAWAL_RESIDUE_RISK = 0.65`, `BASELINE_RESIDUE_RISK = 0`, `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2`, `BASELINE_FOREIGN_MATTER_RISK = 0`. A compliant (non-withdrawal, traceable) lot has zero residue risk; the failure branch is reachable only when a withdrawal is not blocked upstream or lineage is incomplete.
7. **Fine, violation and standing:** `RESIDUE_TEST_FINE_CENTS = 30_000`, `RESIDUE_TEST_FEE_CENTS = 1_500`. Sale failure posts once per `${productId}:${lotId}:${year}` via `residueFineOnceKey`, calls `recordViolation(state, { kind: 'residue_test' })`, and lowers `extendedSystems.marketSalePaths.counterpartyStanding.livestock_buyer` by 10 (clamped at 0).
8. **Paid lab** (`src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`): gates via `residueLabGate` (withdrawal/quarantine/lot hold), charges `RESIDUE_TEST_FEE_CENTS` to `professional_fees`/`cash`, persists result with `withPersistedResidueResults` (or `withResidueRetestResult` on the one allowed retest), applies the same once-keyed fine; a replay returns the persisted result with fee 0.
9. **Non-destructive retry:** `cancel_residue_test` refuses with `ALREADY_TESTED` and returns the unchanged result; `dispose_residue_failed_lot` is the lawful exit (writes off lot book value to losses/inventory, removes lot).
10. **Persisted state and invariants:** `lot.residueTestResult`, `lot.residueTestRetests`, `marketSalePaths.residueFinePosted`; invariants validate inventory seams via the hub.
11. **Scheduler/Night caller:** none for the draw itself; the fine and result are written synchronously by handlers.
12. **Ledger/NAV:** fine debits `fines`, credits `cash`; lab fee debits `professional_fees`, credits `cash`; disposal credits `inventory`, debits `losses`.
13. **Evidence class:** source-verified.

## Defects

- **F-02 (Medium):** `get_food_safety_status` per-lot `saleBlock` is not the sale-gate truth (raw lots always `null`; processed lots cannot report withdrawal).
- **F-06 (Medium):** `get_residue_status` uses aggregate withdrawal across all matching lots rather than per-lot `lotWithdrawalProbe`, contradicting its "same engine test as a sale" description for multi-herd products.
- **F-08 (Low):** the residue failure branch is only reachable when an upstream gate leaks; on a clean compliant run the buyer test is a deterministic pass. This is a design property, not a bug, but it means the persona cannot observe the "risk" mechanic without first encountering a gate defect.

## Stage verdict

**Partially functional.** The test mechanic, seeded stability, persistence, fines, violations, standing and paid lab all exist; readout parity is imperfect and the failure path is reachable only through gate leakage.

