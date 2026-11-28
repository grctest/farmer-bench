# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Payment, field and obligation reads are live | `get_fsa_payment`, `get_field_status`, `get_observation`, `get_upcoming_obligations` | Published in finance/observability registries | n/a (read-only) | n/a | program + field seams | deadline notices | n/a | fsa.ts, observe.ts | source-verified |
| Base acres, APH, planted/filed acres readable | `get_fsa_payment`, `get_programs` | `filedAcreageFor`/readout | n/a | n/a | applications seam | n/a | n/a | observe.ts:1258, programs.ts | source-verified |
| Deadline readouts conflict | `get_upcoming_obligations`, `get_programs` | day-30 vs calibrated window | n/a | n/a | n/a | both published | n/a | A-01 | source-verified |

## Complete source trace

Orientation reads expose base acres, APH, planted/filed history, election/report/payment deadlines, stacking state and enabling tools through `get_fsa_payment`, `get_field_status`, `get_programs` and observations. The two deadline authorities are both published (A-01), so the agent receives contradictory signals about whether the election is open; leased ground is represented consistently as parcels but elected acres are keyed by crop/year.

## Stage findings

- A-01: deadline authority is contradictory.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
