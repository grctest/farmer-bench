# Stage 9 — Observation and auditability of the margin (flower enterprise)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Margin in observation | `flowerEnterpriseObservation` is projected into `buildObservation` at `src/farmbench/engine/observe-views.ts:5321` (prompt FBE-03 resolved) | Pass |
| Per-crop rows | `byCrop` budgets with revenue, cost lines, margin, cull share, demand headroom | Pass |
| Cost provenance | Each cost line carries ledger posting ids or labour posting keys | Pass |
| Margin correctness | Seed/fertility absent (FBE-D); revenue, cull and cooler not year-scoped (FBE-B/FBE-C) | **Gap** |
| Read-only tool | `get_flower_enterprise_budget` phase `*`, returns the same view | Pass |

Finding **FBE-B** (High): `salePostings` and `cullLossPostings` filter ledger memos but not the posting year, and `labourLedgerPostings` is also unfiltered, so a second season's budget mixes prior-year revenue and costs into `yearIndex`. The budget takes `yearIndex` but applies it only to labour-posting records and cooler allocation weights. Fix: filter every posting by its clock year (or persist per-year budget records). Positive regression: year 2 revenue equals only year-2 sale postings. Negative regression: a year-1 sale cannot raise year-2 margin.
