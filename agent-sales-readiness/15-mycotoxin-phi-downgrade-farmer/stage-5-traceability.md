# Stage 5 — Traceability

Does an incomplete lot chain change buyer acceptance, or only emit a notice? **Mostly notice and a softened risk, not a hard gate.** `traceabilityComplete` is a real predicate with two live uses — it supplies `traceable` to the residue test (raising foreign-matter risk from 0% to 20%) and decides the `traceabilityLotId` shown on receipts — but the documented finished-good sale blocker `finishedGoodSaleBlock` has no production caller. A missing chain therefore cannot by itself reject a sale; it only makes a residue-tested product more likely to fail.

## What works

- `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:179-198`) requires a stable `id`/`productId` plus a resolvable origin (`seedLotId`, `seedLot`, `harvestReport`, `origin` string/object). It is tested (`tests/unit/engine/v3-finance-wiring.test.ts:284-285`, `markets-certification-contracts.test.ts:282-300`) and publicly re-exported (`src/farmbench/public/engine.ts:863`). [[lat.md/compliance-trade#Food safety]]
- Its residue effect is real: `residueTestOutcome` takes `traceable` (`food-safety.ts:104-105`) and, when false, uses `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` instead of 0 (`:92,119-122`), which can produce a `FOREIGN_MATTER` failure and the $300 fine (`:156-163`). The call site passes `traceabilityComplete(testedLot)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:280`).
- `traceabilityLotId` (`:219-221`) returns `'UNTRACEABLE'` for an incomplete chain and is echoed in the rejection data (`:344`) and successful sale data (`:706`), so the agent sees the status after the fact.

## What is broken or missing for an AI agent

- **F-02 — `finishedGoodSaleBlock` is unwired.** It is defined at `src/farmbench/engine/food-safety.ts:207-216` and returns `'WITHDRAWAL_ACTIVE'` or `'TRACEABILITY_INCOMPLETE'` for `processed_*` goods, but a Grep across `src/` finds no caller. [[lat.md/compliance-trade#Food safety]] describes it as gating finished-good lots; in the shipped tree the only gate is the probabilistic residue test. An incomplete chain on an untested product (e.g. a crop grain) has no sale consequence at all.
- **Notice-only for grains.** `traceabilityComplete` is referenced only from the livestock sale tool and public barrels (`engine.ts:863`, `engine-operations.ts:48`); no crop `sell_spot` path reads it. The `traceabilityLotId` value is informational, not a gate.
- **No pre-sale traceability read.** `buildObservation` has no lot lineage field (stage 1), so an agent cannot check `traceabilityComplete` before committing to a sale; it discovers `'UNTRACEABLE'` only in the result payload.
- **`withdrawalActive` is likewise soft for animal sales.** `herdWithdrawalActive`/`matchingWithdrawalActive` (`food-safety.ts:51-74`) feed the seeded residue risk rather than a hard block (the sale is attempted and priced), consistent with the file header comment "Nothing prevents the attempt — it is priced" (`:1-8`).

## How to fix

- Call `finishedGoodSaleBlock` at the top of `sellLivestockProduct` (and before any `processed_*` sale in `sell_spot`/`sell_direct`), returning a domain `rejected` code with `enablingTool` when it is non-null; keep the fine path for attempted-withdrawal residues.
- Add lot `traceabilityComplete` and `traceabilityLotId` to the observation and to the `sell_spot` result, and add a seed-1 test asserting an untraceable finished lot is rejected with no cash movement while a traceable lot settles.

## Evidence

Source-verified: `food-safety.ts:51-74,92,104-105,119-122,156-198,207-221`; `registry-livestock-sales.ts:270-281,344,706`; `engine.ts:863`; `engine-operations.ts:48`; `observe.ts:667-748`; tests `v3-finance-wiring.test.ts:284-285`, `markets-certification-contracts.test.ts:282-300`. Probe: no traceability scenario was exercised by the single seed-1 driver run, so the "no hard gate" claim rests on the absence of callers plus source, not on a fabricated probe.
