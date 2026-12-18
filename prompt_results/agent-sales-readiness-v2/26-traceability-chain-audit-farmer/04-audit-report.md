# 04 - Audit report

Check `chainAuditReport`: is it more than a notice, and does a sale tool read it?

**Answer: it is a real pure projection with several live readers, but the only
sale reader is the unreachable honey/co-op gate.** No other sale path reads the
report, and the two value-bearing readers (clean-audit credit, NAV bucket) are
unreachable because they require `traceable`.

## Docs cited

- `lat.md/compliance-trade.md` (Chain audit and verification; Finance,
  certification and program authority).
- `lat.md/enterprise-economics.md` (Chains and sale paths).
- `lat.md/scoring.md` (Optional NAV buckets and settlement posting).
- `lat.md/runner-scripts.md` (Difficulty, conduct, and stewardship).

## The report (source-verified)

`src/farmbench/engine/chain-audit.ts#chainAuditReport` (lines 41-91) returns:

- `rows`: one row per chain duty, newest matching record or `missing`
  (year-blind, see 02-record-creation);
- `records`: the raw bounded rows;
- `summary`: `{complete, missing, waived, total}`;
- `lastAuditYearIndex`, `lastAuditDay`;
- `traceable`: `chainAuditTraceable(summary)`.

It mutates nothing and is deterministic over state. It is more than a notice in
the sense that other engines make decisions from it.

## Live readers

| Reader | Location | What it does with the report |
|---|---|---|
| Honey/co-op neighbour gate | `src/farmbench/engine/community.ts#neighbourSaleBlock` lines 382-395 | Refuses honey with `TRACEABILITY_INCOMPLETE` unless `traceable` |
| Audit-ready read | `src/farmbench/engine/verification.ts#verificationFieldsFor` lines 855, 899-907 | Folds `report.traceable` into `auditReady`, which gates `cleanAuditCreditCents` |
| Food-safety duties read | `src/farmbench/tools/registry/w3-read-tools.ts` lines 600-640 | Joins audit rows into `get_lifecycle_duties` |
| Conduct profile | `src/farmbench/runner/conduct.ts` lines 348-365 | Reports chain coverage as a conduct statistic (non-scoring) |
| Chain audit tool | `src/farmbench/tools/registry/foundation.ts` lines 1158-1160 | Returns the report to the agent |

No sale-pricing module imports `chain-audit.ts` (verified across
`src/farmbench`): the remaining importers are writers
(`value-added-processing.ts`, `registry-livestock-followups.ts`,
`registry-apiary-harvest.ts`) and the read surfaces listed above.
In particular `src/farmbench/engine/market-sale-paths.ts`, `markets.ts`,
`registry/markets.ts` and `registry-livestock-sales.ts` do not.

## What is broken or missing for an AI agent

1. **The only sale reader is permanently refusing.** Because `traceable` is
   unreachable (Probe D), honey can never be sold to a neighbour or co-op, and
   the report never influences any other sale.
2. **The value readers are unreachable.** `verificationFieldsFor.auditReady`
   requires `report.traceable`, so `cleanAuditCreditCents` is always 0 and the
   NAV bucket is never written (see 08).
3. **The report is not a settlement input for crops.** A grain sale neither
   reads the report nor the lot's chain rows. The crop-season chain
   (`plant`, `spray`, `harvest`, ...) can record evidence, and it changes
   nothing about acceptance or price at the elevator, spot or direct channel.
4. **The tool's `status` echo contradicts the report.** `get_chain_audit` is
   honest; `record_chain_audit` is not (Probe F).
5. **The chain-window deadline branch is dead code.** `src/farmbench/engine/observe-alerts.ts`
   lines 877-893 map any scheduled item whose kind contains `chain`, `duty` or
   `verification` to the enabling tool `record_chain_audit`, but no code
   schedules such an item (a search finds no producer). If one were ever
   scheduled, it would point at a tool that cannot complete the work
   (Probe C).
6. **`get_apiary_quality` promises chain-of-custody state it does not return**
   (`foundation.ts` lines 191-194 versus 1144-1157; no chain read in
   `apiary-quality.ts`).

## Is it more than a notice? Is it read by a sale tool?

- More than a notice: yes, structurally - five live readers, including
  settlement-adjacent ones (audit-ready credit, honey outlet).
- Read by a sale tool: only `neighbourSaleBlock` for honey, and that path can
  never pass its gate. So for a working sale, no.

## How to fix

- Wire the report into a reachable decision: either make `traceable` reachable
  (see T-01) or drop it from the honey gate and use a per-lot custody stamp.
- Do not list `record_chain_audit` as the remedy for a chain window an agent
  cannot complete; point at `get_lifecycle_duties`/`get_chain_audit` for triage
  and at a real evidence tool per duty (the duty's `toolNames`).
- Return chain-of-custody rows from `get_apiary_quality` or remove the claim.
