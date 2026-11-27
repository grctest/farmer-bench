# Stage 1 — Identity, role string and hiring

**Stage verdict: Partially functional.** `logistics` is a hired worker role distinct from CONTRACTOR hauling, paid from its own 1700–3000 band.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registered once |
| Reachable | PASS | available gate |
| Executed | PASS | handler |
| Effective | PARTIAL | band via catalog |
| Observable and recoverable | PASS | hire echo |
| Settled and durable | PASS | ledger |
| Repeatable and economical | PARTIAL | needs catalog |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Role `logistics` accepted; band 1700–3000¢/hr | `tools/registry/labor.ts:317; catalog/data/labour/labour.json:21-24` | source-verified |

## Full trace

- **Public tool + schema.** `hire_worker` admits `role=logistics`. _[source-verified]_
- **Handler.** Per-role band validation. _[source-verified]_
- **Engine mutation.** Appends WorkerState; no CONTRACTOR entry created. _[source-verified]_

## Consequence

Hired driver is a worker, not a contractor service; only catalog-context caveat.
