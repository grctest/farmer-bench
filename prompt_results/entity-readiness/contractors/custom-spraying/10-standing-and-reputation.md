# Stage 10 - Standing and reputation consequences

**Claim under test:** +2 honouring, -3 cancellation, the next booking reads the new score, 0/50/100 maps to 0.8/1.0/1.2 capacity, and the score is persisted and surfaced.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| +2 immediate | `hire-contractor.ts:1139-1153` | source-verified | Pass |
| +2 booked | `src/farmbench/engine/coop-system.ts:1252-1279` | source-verified | Pass |
| -3 cancel/forfeit | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| Persisted | `src/farmbench/engine/reputation.ts:208-261` | source-verified | Pass |
| Factor | `src/farmbench/engine/contractor-capacity.ts:499-514` | source-verified | Pass |
| Next booking reads it | `hire-contractor.ts:135-144` | source-verified | Pass |
| Trusted band | `src/farmbench/engine/reputation.ts:96-106` | source-verified | Pass |
| Surfaced | `src/farmbench/tools/registry/machinery.ts:1982-1983`; `src/farmbench/engine/observe-views.ts:5011-5012` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`.
- **Registration and availability.** Stage 1.
- **Handler.** Honour/forfeit calls.
- **Engine mutation.** `adjustReputation`.
- **Scheduler/Night caller.** Night settlement.
- **Persisted state and invariants.** Counterparty record.
- **Observation and alerts.** Score and band.
- **Ledger/NAV.** Not a NAV item.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.
