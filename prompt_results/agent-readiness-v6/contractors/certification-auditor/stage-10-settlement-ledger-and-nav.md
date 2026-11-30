# Stage 10: Settlement, ledger and NAV — Certification auditor (program relationship)

**Stage verdict: Fully functional.** Settlement is single-post and durable.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `postLedgerEntry` for per-acre costs and certified premiums. |
| Registration and availability predicate | Certification status counted by `scoreFarmRun`. |
| Handler and validation/normalization | Costs/premiums post once at their triggers. |
| Engine mutation | Night settlement does not double-post. |
| Scheduler / Night caller | `lending-night.ts` + `runTick`. |
| Persisted state + invariants | Certification/ledger state survives tick/year boundary. |
| Observation / alert / deadline | Statement tools/status expose postings. |
| Ledger / NAV settlement | `scoreFarmRun:968` counts NAV. |
| Exact source symbols | ledger.ts#postLedgerEntry:141; scoring.ts#scoreFarmRun:968; certifications.ts:510 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

None.

## Scope note

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
