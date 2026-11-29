# Stage 11: Failure modes and recovery — `strawberry`

Verdict: **Fully functional (source-verified rejection paths)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Mode | Exact source symbol | Evidence | Result |
|---|---|---|---|
| non-empty field / cash | `perennial-blocks.ts:233-246` | source-verified | specific codes |
| out-of-window / repeated care | `perennial-blocks.ts:309-314`, `:354-359` | source-verified | `PRECONDITION_FAILED` |
| duplicate lot and grade | `perennial-blocks.ts:476-509` | source-verified | `NOT_BEARING`/`ALREADY_HARVESTED`/grade |
| lien-blocked sale | `perennial-blocks.ts:586-589` | source-verified | `SALE_REQUIRES_LIEN_RELEASE` |
| no mint on failure | guard-before-write pattern | source-verified | PASS |

**Trace/analysis:** every rejection returns before mutation; a low grade is a priced outcome rather than a rejection. An in-year strawberry run can exercise every guard inside 365 days, but no runtime probe was authorized — all results are source-derived. One recovery-code exception: ST-03 remaps `DUPLICATE_LOT` at the tool boundary. No failed action mints cash or a lot.
