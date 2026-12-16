# Stage 6 — Observation and alerts (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Pledged collateral view | `get_lender_status.pledgedCollateral` lists id, value, `lienRelease`, `lienPayoff`, `pledged`; plus `payoffReadyIds`, `releasedLienIds` | Pass |
| Next enabling tool | Refusals name `pay_off_lien`/`release_lien`; missing receipt names `record_warehouse_receipt` | Pass |
| Receipt itself observable | No status tool lists lots that carry a live receipt (prompt WR-04); the agent must infer from pledge success or read the raw applications seam | **Gap (WR-B)** |
| Hidden lien | Pledged lots appear in the lender status, so the lien itself is not hidden | Pass |

Finding **WR-B** (Low, prompt WR-04): add a bounded `warehouseReceipts` block (lot id, value, receipt state) to `get_lender_status` or `get_inventory`, with a positive regression (receipted lot listed) and a negative one (unreceipted lot absent).
