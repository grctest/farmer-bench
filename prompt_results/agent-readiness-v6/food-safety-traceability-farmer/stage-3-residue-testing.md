# Stage 3 — Residue testing (food-safety farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
Read-only safety status versus buyer test embedded in sale; lot-stable seeded outcomes, foreign matter, fines, violations, buyer standing, non-destructive retry.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `run_residue_test:55`, `cancel_residue_test:259`, `get_residue_status` registered once. | source-verified |
| Reachable | Screen requires an existing residue-tested lot; state-derived seed/fee. | source-verified |
| Executed | `residueTestOutcome:132` persists `residueTestResult`; replay at `:109-122` returns it with `feeCents: 0`. | source-verified |
| Effective | Withdrawal raises risk to 0.65; untraceable adds 0.2; fine/violation posted once (`:112,124-126`). | source-verified — H-37-1 |
| Observable/recoverable | Persisted result replay is non-destructive; `get_residue_status` read. | source-verified |
| Settled/durable | `residueFinePosted` marker keyed by product/lot/year in extended systems. | source-verified |
| Repeatable/economical | Second screen is free replay; failed test does not destroy inventory. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`; buyer test embedded in `sell_product` / `sellLivestockProduct`.
- **Registration/availability:** `food-safety-residue-lab.ts` tool entries (`:55,259,362`); sales entries in `registry-livestock-sales.ts`.
- **Handler:** residue-lab tool handlers; sales handler `registry-livestock-sales.ts#sellLivestockProduct:357`.
- **Engine mutation:** persists lot result, posts `RESIDUE_TEST_FEE_CENTS` (`food-safety.ts:120`) once; sale failure posts `RESIDUE_TEST_FINE_CENTS` (`:112`) and a violation once (`:631-644`).
- **Scheduler/Night caller:** none for the screen; buyer test runs synchronously at sale.
- **Persisted state/invariants:** `residueTestResult` on lot; `residueFinePosted`; `assertStateInvariants:115`.
- **Observation/alert:** `get_residue_status`; alert enables the lab tool.
- **Ledger/NAV:** fee + fine post once through `postLedgerEntry` (`ledger.ts:141`).
- **Exact symbols:** `src/farmbench/tools/registry/food-safety-residue-lab.ts:55,109,259`; `src/farmbench/engine/food-safety.ts:49,70,132,233`; `src/farmbench/engine/livestock-sale-gate.ts:133`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:616`.

## Positive path
Buy a screen for a clean, traceable lot; assert persisted pass and zero charge on replay.

## Negative / guard path
Screen a lot whose source herd is in withdrawal; assert fail and one fine. Guard gap: `matchingWithdrawalActive` uses species-wide matching when callers omit `sourceHerdIds` (H-37-1), so a different treated animal can fail this clean lot.

## Findings raised in this stage
H-37-1 (High). L-37-4 (buyer-test preview) is **fixed** and re-verified.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — H-37-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
