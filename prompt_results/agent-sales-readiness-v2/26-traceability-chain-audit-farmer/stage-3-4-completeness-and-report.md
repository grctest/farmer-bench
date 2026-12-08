# Stages 3–4: completeness and audit report

## Stage 3 — Completeness (`traceabilityComplete`)

**Verdict: functional as a gate, but not custody-based.**

`traceabilityComplete` (`src/farmbench/engine/food-safety.ts:382-405`) returns true when a lot has a stable `id`/`productId` and any origin: `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport`, or an `origin` string/object with a value. It is fail-closed: a bare id/productId pair returns false.

Live gate callers:

| Outlet | Source | Effect |
|---|---|---|
| Raw livestock residue sales | `registry-livestock-sales.ts:652-665` | `TRACEABILITY_INCOMPLETE` blocks the sale |
| Finished goods | `value-added-processing.ts:444` | `finishedGoodSaleBlock` → `TRACEABILITY_INCOMPLETE` |
| Honey neighbour sale | `community.ts:398-411` | blocks unless `chainAuditReport.traceable` |
| Residue draw | `food-safety.ts:328`, `:826` | untraceable → +0.2 foreign-matter risk |

So an incomplete chain **does** change acceptance and risk. But completeness here means "has a harvest/seed origin", which the engine stamps automatically at harvest; the agent's custody records do not enter this predicate.

## Stage 4 — Audit report (`chainAuditReport`)

**Verdict: partial (report exists, sale coupling is narrow).**

`chainAuditReport` (`src/farmbench/engine/chain-audit.ts:41-91`) builds one row per lifecycle duty from persisted records and sets `traceable = chainAuditTraceable(summary)` where `chainAuditTraceable` requires `total > 0 && complete === total` (`:94-98`).

Live readers:

| Reader | Source | What it does |
|---|---|---|
| Honey neighbour sale | `community.ts:398-411` | gate: `TRACEABILITY_INCOMPLETE` |
| Verification/audit readiness | `verification.ts:860` | feeds `auditReady`/rework, not price |
| Conduct profile | `conduct.ts:351` | reports coverage, not price |

No crop, grain or specialty sale path reads `chainAuditReport` for acceptance or price. Because `traceable` requires *every* duty complete and waived rows never count, the honey gate still demands a full five-chain completion even though the agent can now record audits through `record_chain_audit` (see NEW-01/NEW-02 in [findings-and-fixes.md](./findings-and-fixes.md)).
