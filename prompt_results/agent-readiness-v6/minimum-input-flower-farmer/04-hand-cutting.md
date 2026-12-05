# Stage 4 — Hand cutting

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `harvest_field` per cut | Required `fieldId` (`registry.ts:297`) | Completion `applyFlowerHarvestCompletion` (92 stage 04) | Lot `FL-<order.id>` per cut | — | source-verified | Pass |
| Executed (employed path) | — | — | `postFlowerCutLabour` requires employed worker + cut_gloves PPE + shift cap (`labor.ts:241-266`); posts labor/accounts_payable, once per crop/year/cut key (`205-240,273-319`) | Posting key in budget | Pay accrues on worker | source-verified | Partial (M93-07: persona has neither hired worker nor necessarily PPE) |
| Executed (owner path) | — | — | Owner/no-worker route: posting undefined ⇒ fallback cash entry debit labor/credit cash at `handHarvestLabourRequirementForCrop` rates — cut_flowers 48,000¢/ac, 12 h/ac (`scheduler/capacity.ts:219-225`) scaled by booked-hours factor (`crop-completion.ts:1545-1580`). **MI-04 resolved** | — | Cash balance re-derived from ledger | source-verified | Pass |
| Effective | Hours cap 24h/cut (`labor.ts:188-192`); value factor `physicalDay/(physicalDay+hours)` floor 0.5 cuts lot unit value for slow owner cuts (`195-203`, applied `crop-completion.ts:1483-1490`) | — | Large fields: hours cap means per-acre labour cost does not scale past 24h in employed posting path; fallback path uses acres directly — paths diverge by operator type | — | — | source-verified | Partial (M93-07) |
| Reachable | **Cooler gate precedes minting**: no serviceable cooler ⇒ queued, no lot, no labour (`crop-completion.ts:1399-1432`) | — | Hand cutting cannot complete lean (stage 06) | Queue notice | — | source-verified | **Fail for absent-cooler persona** (M93-01) |
| Durable | Unique lot ids per cut (`FL-<order>`, zoned `-cutN`) | — | Fatigue: employed path accrues via `updateWorkerDay` (`labor.ts:267-271`); owner path records no fatigue seam in traced excerpt | — | Postings invariant-bounded by key | source-verified | Partial |

## Trace

The hand-cut economics are real and posted: owner cuts cost 48,000¢/ac/cut in cash (cut_flowers) whether or not a worker posting exists. The employed path is stricter (worker + PPE + cap) and is *not* the shoestring route. But every route is downstream of the cooler gate — labour is never even posted when the cut queues.

Findings: M93-01, M93-07.
