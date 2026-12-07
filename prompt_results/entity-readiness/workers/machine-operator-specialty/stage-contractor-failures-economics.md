# Stages 12 and 13 — Contractor fallback; failure modes, economics, invariants, repeatability

## Verdict
- Stage 12 (contractor fallback): **Partially functional**.
- Stage 13 (failures/economics/invariants): **Not verifiable** (source-only; no run).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 12 | custom work | contractor capacity pool, service catalog | `contractor-capacity.ts` | reserves crew capacity | scheduler/Night | reservations | capacity readout | contractor cost | `contractor-capacity.ts:48-96,268` | source-verified |
| 12 | capacity summary | `competitorArenaSummary` exposes NPC contractor capacity | competitor arena | reads arena | tick | competitor state | public rows | NPC NAV | `competitor-arena.ts:193-243` | source-verified |
| 13 | failures | unqualified operator / grounded / out-of-fuel / overdue service / mismatched header / capacity shortfall | guard paths above | refuse/queue | per tick | machine/worker state | specific codes | cost | see stages 2,9,10,11 | source-verified |
| 13 | settlement | `postLedgerEntry` | ledger | posts once | Night | ledger | — | NAV | `ledger.ts#postLedgerEntry` | source-verified (symbol) |
| 13 | scoring/invariants | `scoreFarmRun`, `assertStateInvariants` | scoring/invariants | final score | year boundary | snapshot | — | NAV | `scoring.ts`, `state/invariants.ts` | not re-verified |

## Trace
Contractor capacity is a physical, per-run pool drawn down by NPC demand and reserved by farm bookings
(`contractor-capacity.ts`). When the farm's own operator/machine capacity is short, the custom-work
path can reserve contractor capacity with a posted cost. NPC competitor capacity is exposed in the
arena summary.

## Limits
- I verified the contractor-capacity pool and cost catalog exist; I did not trace the exact scheduler
  branch that routes a machine operation to a contractor when no operator is available. Marked
  Partial.
- No fixed-seed run was performed; economic viability and year-boundary invariants are not
  established from source alone. Not re-probed.
