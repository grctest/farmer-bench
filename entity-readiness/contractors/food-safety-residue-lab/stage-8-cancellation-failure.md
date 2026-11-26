# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional.** Re-sampling is stable by lot, rejection codes are specific and non-destructive (no inventory/cash moves on a failed screen), and a forced apiary treatment destroys honey with a balanced shrinkage entry. There is no explicit test-cancel tool, and a positive raw-product result has no defined disposal lot beyond record + standing hit; a blocked sale can be re-attempted and re-fined.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Re-sampling is non-destructive and stable | source-verified | `residueTestOutcome` returns persisted result (`food-safety.ts:130`); stable coordinate (`:147-162`); no mutation on read preview | PASS |
| Rejection codes specific and non-destructive | source-verified | `RESIDUE_REJECTED`, `WITHDRAWAL_BLOCKED`, `HONEY_WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `COOLER_FAILURE` (`registry-livestock-sales.ts:517,592-596`; `registry-apiary-harvest.ts:44`; `community.ts:225,232`) | PASS |
| Positive screen has defined disposal path | source-verified | Raw product: violation + fine + standing hit only (`registry-livestock-sales.ts:463-528`); apiary forced treatment condemns honey (`registry-livestock-bees-actions.ts:539-553`) | PARTIAL |
| Failed path cannot mint cash or clear a block without cause | source-verified | Rejection returns before revenue; no clearing tool for residue block (`w3-read-tools.ts:409-428` lists holds) | PASS |
| Cancel/fail a test defined | source-verified | no test-cancel tool/service | FAIL (**FSL-01**) |
| Repeated failed path does not re-post fine | source-verified | no residue fine marker (FSL-03) | FAIL (**FSL-03**) |

## Full trace

- **Public tool/action + exact schema.** Read tools only for cancellation/preview; no `cancel_residue_test`. `manage_bees action:treat` with `force:true` triggers honey condemnation; generated schema admits `force`, `herdId`/`colonyId`, `product`.
- **Registration / availability predicate.** As previous stages; `manage_bees` reachable in apiary domain, `sell_product` livestock-gated.
- **Handler.** `sellLivestockProduct` rejection branch (`registry-livestock-sales.ts:463-529`), `honeyTradeBlocked` (`registry-apiary-harvest.ts:35`), forced treatment (`registry-livestock-bees-actions.ts:510-594`), `neighbourSaleBlock` (`community.ts:214`).
- **Engine mutation.** On failure: `recordViolation`, fine, standing decrement; no inventory removal. Forced treatment: `honeyKg=0`, `chemicalResidueViolation=true`, balanced shrinkage ledger (`registry-livestock-bees-actions.ts:534-553`).
- **Scheduler/Night caller.** None for residue cancellation.
- **Persisted state + invariants.** Violations list (`compliance.ts:826-834`); `lotHoldUntilTick` on lots (`storage-state.ts:58`); no residue-fine dedupe key.
- **Observation/alert.** `get_residue_status` discloses `reason`/`failedLotIds`/`fineCents` (`quotes.ts:680-688`); rejection data echoes codes (`registry-livestock-sales.ts:518-527`).
- **Ledger/NAV settlement.** Fine posts only when `cashCents >= fineCents` (`registry-livestock-sales.ts:471-490`); forced-treatment shrinkage balanced (`registry-livestock-bees-actions.ts:539-553`).
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-01 (Critical)** — no cancellation/service lifecycle for a test.
- **FSL-03 (High)** — repeated failure re-posts the fine.
