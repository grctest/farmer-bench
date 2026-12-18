# Stage 10 — Standing and reputation consequences

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The +2/−3 moves, persistence and readouts are implemented, and the next booking re-reads the updated
score. The published 0.8/1.0/1.2 allocation band is only half real: 1.2 is capped away and the factor
also changes the quoted price, so standing is not the pure allocation signal the docs describe.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| +2 for honouring | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` → `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)`; immediate hires also +2 in `hire-contractor.ts` | source-verified | Pass |
| −3 for cancellation | `#settleBookingForfeiture` → `adjustReputation(..., -3, reason, clock)` | source-verified | Pass |
| Moves come from `bookContractor`/`cancellationPenaltyCents` | `bookContractor` is a pure capacity function and never touches reputation; the moves live in the tool and Night settlement | source-verified | **Mismatch with the prompt's symbol claim** (behaviour is present, owner is different) |
| Next booking reads the updated score | `hire-contractor.ts#contractorContext` → `getCounterpartyReputation(state,'contractor').score` on every quote/booking | source-verified | Pass |
| 0/50/100 maps to 0.8/1.0/1.2 | `src/farmbench/engine/contractor-capacity.ts#contractorAllocationFactor` | source-verified | Pass as a factor |
| 0/50/100 maps to 0.8/1.0/1.2 **capacity** | `#contractorAvailableCrewDays` caps at physical free days, so 100 behaves as 1.0; below 50 the factor reduces headcount | source-verified | **Fail** — CD-05 |
| Score persisted | `state.reputation.counterparties['contractor']` written by `#adjustReputation`, clamped 0..100 | source-verified | Pass |
| Surfaced in observation/status | `src/farmbench/engine/observe-views.ts` contractor block: `contractorScore`, `contractorBand`, `contractorAllocationFactor`; `get_contractor_market` and `get_shared_market` publish `contractorScore`; `get_reputation` exposes the graph | source-verified | Pass |

## Full trace

1. A booking is honoured at Night → `adjustReputation(+2)` → `state.reputation.counterparties.contractor.score`
   increases by 2 (clamped at 100), with `lastReason`/date stamped.
2. A booking is cancelled or lapses → `settleBookingForfeiture` → `adjustReputation(−3)`.
3. The next `hire_contractor` call → `contractorContext` reads the score → `bookContractor` →
   `contractorAdjustedRemainingPct` multiplies remaining capacity by `0.8 + score/250` (clamped).
4. The adjusted remaining is used both for the availability cap and for the quoted rate.
5. `buildObservation` publishes score, band and factor every round; the market tools publish the
   score; the reputation graph publishes the record.
6. Persistence: ordinary `state.reputation`; not valued into NAV (`src/farmbench/engine/reputation.ts`
   header comment).

## Findings

- CD-05 (Medium): allocation factor is not capacity-only and 1.2 is ineffective.
- CD-14 (Medium): the market view publishes uncapped availability at high standing.
