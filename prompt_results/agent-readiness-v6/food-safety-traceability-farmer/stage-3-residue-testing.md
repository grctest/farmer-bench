# Stage 3: Residue testing — food-safety-traceability-farmer

## Stage verdict

Partially functional (buyer test embedded in sale; lot stability defect — source-verified)

## Scope

Read-only safety status versus the buyer test inside `sell_product`; tested products, lot-stable seeded outcomes, foreign matter, fines, violations, buyer standing and non-destructive retry.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `sell_product` (`livestock`, M/A/E) and read-only safety status (single entries) | source-verified |
| Provider schema / fallback / aliases | Sale reads product/qty/lotId; no caller test outcome accepted; lot/product aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher validates inventory, phase and result codes; `RESIDUE_REJECTED` is a typed rejection | source-verified |
| Handler | `sellLivestockProduct` calls `residueTestOutcome` with seed/product/lotId/clock/withdrawal/traceability | source-verified |
| Engine mutation | On failure posts a `fines`/`cash` entry, `recordViolation`, a buyer-standing hit of 10 and returns `RESIDUE_REJECTED` with no inventory removal | source-verified |
| Scheduler / Night caller | No Night caller: the buyer test is synchronous at sale time | source-verified |
| Persisted state / invariants | Lot id, violation records and standing bounds are checked by the invariant hub | source-verified |
| Observation / alert | `get_food_safety_status` does not preview the draw; rejection data exposes reason, risk and lotId | source-verified |
| Ledger / NAV / scoring | A failed test posts fine and violation once; cash/NAV reflect the fine; `deferredSaleClawbackCents` prices any receivable | source-verified |

## Positive path

A residue-tested product from a lot inside withdrawal has a 65% seeded residue risk; a failing draw fines the farm, docks buyer standing and leaves inventory intact for a later legal sale.

## Negative / guard path

An untested product returns `tested:false`; insufficient cash to pay the fine records the violation but posts no fine; the draw re-rolls across days (M-37-1).

## Exact source citations

- src/farmbench/engine/food-safety.ts#residueTestOutcome#RESIDUE_TEST_FINE_CENTS
- src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-37-1 (Medium)** — Buyer-test outcome is not lot-stable across days/phases.
