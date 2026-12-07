# Stage 1 — Hiring

Tools: `get_hire_market`, `hire_worker`, `fire_worker`, `rest_worker`, `promote_worker`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `laborToolEntries` registered in `tools/registry/labor.ts:308`; `promote_worker` at `labor.ts:733`, `rest_worker` at `labor.ts:790` |
| Reachable | PASS | Hiring path is owner-cash gated; no hidden state identified |
| Executed | PASS (source) | `hireMarketCandidate`/`hireMarketPoolSize`/`hireSurgeMultiplier` at `engine/labour-management.ts:614-770` |
| Effective | PARTIAL | Candidate skill/reliability derived from seed+phase; wage bands validated |
| Observable | PASS | Market index and ask exposed by `get_hire_market` |
| Settled/durable | PARTIAL | Hiring cost is a one-off ledger debit (see `hiringCostCents`, `labour-management.ts:677`) |
| Repeatable/economical | NOT VERIFIED | No fixed-seed 365-day crew economics run |

## Trace
- Tool/schema: `hire_worker` accepts market index or explicit role/skill/wage/certifications (registry `labor.ts`).
- Registration/availability: `laborToolEntries` (`tools/registry/labor.ts:308`).
- Handler/engine mutation: `hireMarketCandidate` (`engine/labour-management.ts:717`), `hireMarketPoolSize` (`:619`), `hireSurgeMultiplier` (`:614`).
- Scheduler/Night caller: labour system creation (`engine/labor-system.ts:534`).
- Persisted state/invariants: worker records on the `labour` seam; reserve head cap `MAX_RESERVE_ON_CALL_HEAD = 10` (`labour-management.ts:183`) documented as matching the hiring headcount cap.
- Observation/alert: hire market and crew guidance (`crewGuidance`, `labour-management.ts:160-170`).
- Ledger/NAV: `hiringCostCents` (`labour-management.ts:677`) posts the one-off cost.
- Evidence class: source-verified.
- Note: the 10-hand headcount cap itself was not located as a single exported constant; the reserve cap comment at `labour-management.ts:183` and owner span at `delegation.ts:35` both cite ten. Treated as Effective=PARTIAL rather than a defect.
