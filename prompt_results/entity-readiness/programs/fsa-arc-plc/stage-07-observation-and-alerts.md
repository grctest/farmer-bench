# Stage 7 - Observation and alerts (`arc_plc`)

What `get_programs`, `buildObservation`, `get_upcoming_obligations` and the alert
feed disclose about eligibility, acres, deadlines and the next enabling tool.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| `get_programs` registration | `domain: observe`, `phase: '*'` | `src/farmbench/tools/registry/observe.ts:1297-1305` | source-verified |
| FSA entries listed | only crops with an existing `arc_plc:` election | `observe.ts:1308-1325` | source-verified |
| Per-crop disclosure | eligibility + reasons (+ `MISSING_PROGRAM_DOCUMENTS`), base acres, filed acreage, full payment readout, deadlines, signup window, enabling tools | `observe.ts:1326-1368` | source-verified |
| Constants disclosed | none (no AGI ceiling, payment limit, base-acre factor) | `observe.ts:1326-1368`; `programs.ts:294-302` | source-verified |
| Enabling tools | `apply_grant`, `file_acreage_report`, `close_program_documents` - no `record_arc_benchmark` | `observe.ts:1364-1368` | source-verified |
| `buildObservation` FSA slice | none; only `programHints` when applications exist | `src/farmbench/engine/observe-views.ts:1252-1261`; slice type `observe.ts:2013-2017` | source-verified |
| `programHints` content | raw application key -> `enroll_crp` or `get_programs` | `observe-views.ts:1255-1260` | source-verified |
| Alert feed | FSA deadlines only after an `arc_plc:` election exists | `src/farmbench/engine/observe-alerts.ts:905-935` | source-verified |
| Alert enabling tools | election/basis `apply_grant`, acreage `file_acreage_report`, payment `get_fsa_payment` | `observe-alerts.ts:920-934` | source-verified |
| Obligations feed | election, acreage, payment deadlines + signup window, unconditional | `registry/finance.ts:258-266`, `:1057-1064` | source-verified |
| Upcoming-deadline alerts for other risk domains | `get_upcoming_obligations` covers them in one place | `registry/finance.ts:243-290` | source-verified |

## Trace

`get_programs` is the richest FSA surface. For each crop that already has an
election it returns state-backed eligibility, base acres, the latest filed
acreage, the full payment readout (election, planted acres and source, benchmark
and its validation, spot check, gross/sequestration/net) and the three dated
deadlines with their enabling tools. It does **not** list a crop before the
election, so an agent cannot see base acres or eligibility while deciding
whether to enrol. The AGI ceiling, payment limit and base-acre factor are never
published by any tool. `record_arc_benchmark` is absent from the enabling-tool
list even though ARC pays nothing without a benchmark.

`buildObservation` has no FSA-specific slice at all. The only FSA material is
`programHints`: one entry per application key, mapping `crp:` keys to
`enroll_crp` and everything else to `get_programs`, capped at
`SALES_SLICE_LIMIT`. That is an index, not a readiness hint: it does not say
which deadline is next, whether eligibility passes, or what to do.

Alerts are better: once an election exists, `observe-alerts.ts` pushes the
election, election-basis, acreage and payment deadlines into the alert feed.
Before an election there are no FSA alerts; `get_upcoming_obligations` covers
that gap by publishing the same three deadlines plus the signup window
unconditionally.

One inconsistency: the payment alert names `get_fsa_payment` as the enabling
tool, while `get_programs` and `get_upcoming_obligations` name
`close_program_documents`, which is the actual precondition for settlement.
`get_fsa_payment` is a readout and cannot unblock the payment.

## Gate classification

- **Observable: partial** - deadlines and post-election eligibility are
  disclosed; pre-election eligibility/base acres and the constants are not.
- **Recoverable: pass** - every withholding notice names the next step
  (`close_program_documents`, `record_arc_benchmark`, `file_acreage_report`).
- **Enabling-tool accuracy: partial** - payment alert names a readout.
