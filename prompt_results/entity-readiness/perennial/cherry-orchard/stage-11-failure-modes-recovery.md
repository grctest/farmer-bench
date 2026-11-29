# Stage 11: Failure modes and recovery — `cherry`

Verdict: **Fully functional (source-verified rejection paths)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Mode | Exact source symbol | Evidence | Result |
|---|---|---|---|
| non-empty field | `perennial-blocks.ts#establishBlock:233-242` | source-verified | `FIELD_OCCUPIED` |
| insufficient cash | `perennial-blocks.ts:244-246,319-321,364-366` | source-verified | `INSUFFICIENT_FUNDS` |
| out-of-window prune/thin | `perennial-blocks.ts:309-311,354-356` | source-verified | `PRECONDITION_FAILED` |
| repeated work same year | `perennial-blocks.ts:312-314,357-359` | source-verified | `PRECONDITION_FAILED` |
| NOT_BEARING / low grade | `perennial-blocks.ts:476-477,502-509` | source-verified | specific codes |
| lien-blocked sale | `perennial-blocks.ts:586-589` | source-verified | `SALE_REQUIRES_LIEN_RELEASE` |
| no mutation on failure | guard-before-write pattern | source-verified | PASS |

**Trace/analysis:** all guards are pure early returns; `applyBlockWork` is reached only after window, annual and cash checks. A low grade still mints a lot but prices at the 0.85/0.65 factor rather than rejecting it. One recovery-code exception: CH-03 remaps `DUPLICATE_LOT` at the tool boundary. No failed action mints cash or a lot.
