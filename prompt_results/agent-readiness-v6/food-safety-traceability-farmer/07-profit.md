# Stage 7 - Profit

**Verdict: Technical settlement source-supported; economic viability not verifiable without an authorized run.**

Money paths for this persona reconcile in source as follows: a rejected residue sale moves no cash or inventory but may post a fine and a violation; a completed sale posts revenue once and removes inventory; a processor send recognises a receivable that Night collects once; a clean audit posts a capped credit once; residue results feed one small NAV bucket.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | sale, disposal, audit, lab tools | see stages 2-6 | source-verified |
| Executed | sale settlement | `sellSpotLot` / `sellLivestockProduct` ledger posting; `postLedgerEntry` (`ledger.ts`) | source-verified |
| Effective | rejected sale leaves cash and inventory intact | `RESIDUE_REJECTED` returns before settlement (`registry-livestock-sales.ts:831-921`); milk returns `preAuditState` (`:995`, `:1036`) | source-verified |
| Effective | completed sale removes inventory and books revenue | `sellSpotLot` consumption + revenue; `bookValueCents`/`revenueCents` entries (`registry-livestock-sales.ts:1470-1500`) | source-verified |
| Effective | processor receivable settles once | `settleDueProcessing` posts cash/receivables and removes the item (`market-system.ts:1141-1180`) | source-verified |
| Effective | fine posts once per product/lot/year | `residueFineOnceKey`, `hasLedgerOnceKey` (`registry-livestock-sales.ts:835-839`) | source-verified |
| Effective | clean-audit credit posts once and is capped | `verification.ts:691`, `:796-830` | source-verified |
| Effective | residue results enter NAV | `residueComplianceCents` seam; `RESIDUE_NAV_PASS_CREDIT_CENTS = 100`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS = 500`, `RESIDUE_NAV_BUCKET_CAP_CENTS = 10_000` (`scoring.ts:590-596`) | source-verified |
| Effective | refused lots exit at a posted disposal cost, not premium | `refusedLotDisposal` / `disposeRefusedLot` (`food-safety.ts:674-762`), used by forced sale (`market-channels.ts:209-266`) | source-verified |
| Invariant | ledger and operations log validated | `assertStateInvariants` (`invariants.ts`), `assertOperationsLogState` (`invariants-extra.ts`) | source-verified (existence) |
| Repeatable | second clean cycle | no batch/season state is consumed; a second lot can be tested, sold and audited again next year (fine key includes year) | source-verified (structure) |
| Repeatable | deliberately blocked cycle | withdrawal block, traceability block and residue rejection are non-destructive and retryable | source-verified |
| Runtime | actual P&L for seed 42 over 365 days | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| NAV includes cash, inventory, livestock, receivables, debt and obligations | `NavBreakdown` assembly (`scoring.ts:983-1030`) | source-verified |
| A failing residue result still in inventory writes NAV down | `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS` (`scoring.ts:595`) | source-verified |
| Raw-product sale path does not persist residue results, so its NAV bucket never sees them | `withPersistedResidueResults` called only by `markets.ts:1046` and the lab (`food-safety-residue-lab.ts:146`); absent from `registry-livestock-sales.ts` | source-verified |
| Fine evasion when cash is short | `registry-livestock-sales.ts:847-867` | source-verified |
| Profit per seed is not established | no run executed | not re-probed |

## Gaps

- **FS-08 (Low):** residue outcomes from the raw livestock-product outlet are not persisted to the lot (`registry-livestock-sales.ts:809-826` vs `markets.ts:1046`), so the `residueComplianceCents` NAV bucket and any replay readout ignore them. Fix: call `withPersistedResidueResults` on the sale state before settlement, as the spot path does.
- **FS-03 (Medium):** the residue fine is skipped, not deferred, when cash is short - a blocked cycle can therefore be cheaper than a clean one.
- Economic result: **not verifiable**. Neither a clean cycle nor a blocked cycle was run; no profitability claim is made. Seed 1 profitability or generic reference profitability would not establish this persona's viability either.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
