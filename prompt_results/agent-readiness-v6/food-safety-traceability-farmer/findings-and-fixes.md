# Findings and fixes — food-safety traceability farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). Every prior finding's exact symbol was re-opened; `food-safety.ts` and the sale-outlet callers were re-checked in their current owners. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| H-37-1 | High | 3,5 | `matchingWithdrawalActive` keeps a species-wide fallback when `sourceHerdIds` is empty (`food-safety.ts:86-94`); live sale-time callers `livestock-sale-gate.ts:142` and `registry-livestock-sales.ts:619` omit lineage, so a treated cow of the same species blocks an unrelated clean raw lot. Graded/value-added paths do pass `sourceHerdIds` (`value-added-processing.ts:348,441`). | src/farmbench/engine/food-safety.ts#matchingWithdrawalActive:70; src/farmbench/engine/livestock-sale-gate.ts#withdrawalActive:142; src/farmbench/tools/livestock/registry-livestock-sales.ts:619 | source-verified | Require explicit lineage at sale: when a raw lot has no `sourceHerdIds`, return a specific `TRACEABILITY_INCOMPLETE` block instead of any-same-species withdrawal matching. | A clean lot with a valid source herd sells after its own withdrawal. | A lot with a treated source herd stays blocked even when another herd is clean. |
| M-37-2 | Low (residual) | 4 | `processedProductResiduePossible` still matches only `processed_*` (`food-safety.ts:49-51`) and `finishedGoodSaleGate` still returns null for non-prefixed ids (`value-added-processing.ts:422`). A separate `gradedLotSaleGate` (`:332`) now covers graded lots and every minted finished good uses `processed_${kind}` (`:752`), so the exploitable surface is largely closed. | src/farmbench/engine/food-safety.ts#processedProductResiduePossible:49; src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:417 / #gradedLotSaleGate:332 | source-verified | Key both gates on a persisted `processedFromLotId`/lineage flag instead of a string prefix; keep `gradedLotSaleGate` as the graded-lot authority. | Any value-added batch inherits withdrawal and trace gates regardless of id spelling. | A lot with no lineage cannot be renamed to evade the gate. |
| E-37-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the published reference belongs to the scripted driver. | committed-artifact / source-only | committed-artifact | Authorize a fixed-seed 365-day persona probe recording `seed`, `rulesetId`, opening scenario and horizon; reconcile fines, rejected sales and NAV. | Clean saleability yields higher persona NAV than the blocked control. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **H-37-1 — STILL OPEN (source-verified).** Species-wide fallback at `food-safety.ts:86-94` remains and is reached by live sale-time callers without lineage.
- **M-37-2 — PARTIALLY RESOLVED / DOWNGRADED to Low (source-verified).** `gradedLotSaleGate` added; all minted finished goods use the `processed_` prefix. Residual prefix dependency noted.
- **M-37-3 — FIXED (re-verified).** `finishedGoodSaleGate` now called from `market-system.ts:1180`, `markets.ts:171`, `market-channels.ts:675`, `markets-specialty.ts:995`; `gradedLotSaleGate` at `market-channels.ts:638`.
- **L-37-4 — FIXED (re-verified).** `run_residue_test` provides the agent-invocable pre-sale screen; result persisted and replayed without a second charge.

## Now-fixed items (resolved since earlier audits, re-verified current)

- M-37-3 (sale-outlet parity) and L-37-4 (buyer-test preview) — fixed and re-verified. **source-verified.**
