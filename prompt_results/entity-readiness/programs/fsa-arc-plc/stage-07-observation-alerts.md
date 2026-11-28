# Stage 7 — Observation and alerts

Verifies `get_programs` and observations disclose eligibility, acres, deadlines and next tool.

| Claim | Evidence | Class |
|---|---|---|
| Readout fields | `tools/registry/observe.ts#get_programs:1217-1315`: eligibility, reasons, base/filed acres, payment readout, deadlines with enabling tools | source-verified |
| FSA payment readout | `engine/fsa.ts#fsaPaymentReadout:58-151` (reference/spot/benchmark, gross/net, verification code) | source-verified |
| Withhold notices | `ACREAGE_REPORT_LATE`, `ACREAGE_SPOT_CHECK_FAILED`, `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID` (`programs.ts:1243-1338`) | source-verified |
| Recorded election day ignored in readout | `enrolledDay: state.clock.day` (`:1234`) — FA-01 | source-verified |
| Stale signup flag | `signupWindowUnenforced: false` vs doc comment (`fsa.ts:42-43,109`) — FA-03 | source-verified |

**Trace:** `buildObservation`/`get_programs` → enabling tools. Alerts are durable notices, non-destructive.
**Verdict:** PARTIAL — FA-01, FA-03.
