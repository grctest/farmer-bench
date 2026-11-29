# Findings and fixes — food-safety traceability farmer (re-run 2026-11-29)

**Re-derived from current source at HEAD `b170effb`.** Every prior finding's exact symbol was re-opened in its current owner after the `b22a8a34` → `b170effb` changes. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| H-37-1 | High | 3, 5 | `matchingWithdrawalActive` species-falls back when no lineage is passed (`food-safety.ts:86-94`); both live raw-sale callers omit `sourceHerdIds` (`livestock-sale-gate.ts:143-147`, `registry-livestock-sales.ts:620-624`), and `residueTestAcrossLots` applies the single scalar to every saleable lot (`:233-268`). One treated cow therefore raises residue risk on an unrelated clean lot. | src/farmbench/engine/food-safety.ts#matchingWithdrawalActive:70; src/farmbench/engine/livestock-sale-gate.ts#livestockResidueTest:133; src/farmbench/tools/livestock/registry-livestock-sales.ts:616 | source-verified | Thread each lot's persisted `sourceHerdIds` into a per-lot withdrawal predicate; when raw lineage is absent return a specific `TRACEABILITY_INCOMPLETE` block instead of same-species matching. | A clean lot from an untreated herd passes while a different herd withdraws. | A lot whose source herd is in withdrawal stays blocked even when another herd is clean. |
| M-37-2 | Low (residual) | 4 | `processedProductResiduePossible` matches only the `processed_` prefix (`food-safety.ts:49-51`) and `finishedGoodSaleGate` returns null for non-prefixed ids (`value-added-processing.ts:428`). `gradedLotSaleGate` (`:334`) now covers graded lots and all minted goods use `processed_${kind}` (`:767`), so the residual is prefix-dependence, not an open evasion. | src/farmbench/engine/food-safety.ts#processedProductResiduePossible:49; src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:423 / #gradedLotSaleGate:334 | source-verified | Key both gates on a persisted lineage flag/`processedFromLotId` rather than an id prefix; keep `gradedLotSaleGate` as the graded-lot authority. | Any value-added batch inherits withdrawal and trace gates regardless of id spelling. | A lot with no lineage cannot be renamed to evade the gate. |
| E-37-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the committed reference belongs to the scripted driver, not to this saleability strategy. | `docs/reference/scripted-year-baseline.json` (committed-artifact); source-only otherwise | committed-artifact / source-only | Authorize a fixed-seed 365-day persona probe recording seed, rulesetId, opening and horizon; reconcile fines, rejected sales, inventory removal and NAV. | Clean saleability yields higher persona NAV than the blocked control. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **H-37-1 — STILL OPEN (source-verified).** Line numbers shifted; behavior unchanged in current owners.
- **M-37-2 — STILL OPEN at Low (source-verified).** `gradedLotSaleGate` mitigation retained; prefix dependency remains.
- **M-37-3 — FIXED (re-verified).** Four live sale-outlet callers of `finishedGoodSaleGate`, one of `gradedLotSaleGate`.
- **L-37-4 — FIXED (re-verified).** `run_residue_test` persists a replay-stable, once-charged screen.

## Now-fixed items (resolved, re-verified current)

- M-37-3 multi-outlet finished-good parity and L-37-4 buyer-test preview. **source-verified.**

## Not re-probed

No dispatcher run, `bun test`, check chain, script or live model provider was executed; no operator authorization for a probe was present. Runtime success or persona profitability is not claimed.
