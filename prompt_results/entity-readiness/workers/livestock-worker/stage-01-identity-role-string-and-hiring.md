# Stage 1 — Identity, role string and hiring

**Stage verdict: Partially functional.** `livestock` is accepted and paid from its own 1600–2800 band; the two production specialties attach as worker-seam values, not role strings.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registered once |
| Reachable | PASS | available gate |
| Executed | PASS | handler builds WorkerState |
| Effective | PARTIAL | per-role band via context.catalog |
| Observable and recoverable | PASS | hire echo |
| Settled and durable | PASS | ledger+cash persist |
| Repeatable and economical | PARTIAL | band needs catalog |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Role string `livestock` accepted; band 1600–2800¢/hr | `src/farmbench/tools/registry/labor.ts:317; catalog/data/labour/labour.json:15-20` | source-verified |
| `ROLE_WAGE_BAND` maps `livestock`→`livestock` | `src/farmbench/engine/labour-management.ts:139-146` | source-verified |
| Standing duties are `CareTask` values | `src/farmbench/engine/care.ts:20-30` | source-verified |

## Full trace

- **Public tool + schema.** `hire_worker` (`labor.ts:311-319`) admits `role`, `hourlyWageCents`, `skill`. _[source-verified]_
- **Handler.** Validates livestock band from `context.catalog.labour.wage_bands` (`labor.ts:429-466`). _[source-verified]_
- **Engine mutation.** Appends `WorkerState`; no silent role upgrade to `operator`. _[source-verified]_
- **Scheduler / Night.** Night pay at `labor-system.ts:1052`. _[source-verified]_
- **Observation.** `get_hire_market` publishes candidates. _[source-verified]_
- **Ledger / NAV.** Hire cost posted once. _[source-verified]_

## Consequence

No role confusion; only the missing-catalog fallback caveat applies.
