# Stage 4 — Standing effects

`get_reputation` (`*`), `get_community` (`*`), `hire_contractor`,
`cancel_contractor_booking`.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `communityToolEntries` `src/farmbench/tools/registry/community.ts`; contractor entries `src/farmbench/tools/registry/machinery/hire-contractor.ts` |
| Reachable | Pass | source-verified | reads phase `*`; bookings need capacity |
| Executed | Pass | source-verified | `bookContractor`, `cancellationPenaltyCents` `src/farmbench/engine/contractor-capacity.ts:456-476` |
| Effective | Pass | source-verified | `reputationAdjustedContractorCapacityPct` `contractor-capacity.ts:499-514` scales priority (capped at physical free days) |
| Observable | Pass | source-verified | `get_reputation` / `get_community` |
| Settled/durable | Pass | source-verified | cancellation forfeits `CONTRACTOR_CANCELLATION_PCT = 0.25` |
| Repeatable | Pass | source-verified | standing persists |

## Trace

- Handler → engine: `hire_contractor` calls `bookContractor`; cancel posts
  penalty through `cancellationPenaltyFromCostCents`
  (`contractor-capacity.ts:472-476`).
- Scheduler/Night: `settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:963`)
  via `src/farmbench/engine/labor-system.ts:516`.
- Persisted state: contractor bookings, counterparty standing.
- Ledger/NAV: cash for bookings and penalties.
- Source symbols: `src/farmbench/engine/reputation.ts#adjustReputation`,
  `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct`.

## Advertised-but-dead feedback

`manage_harvest action=crew` posts a fixed cost and does **not** touch contractor
reputation, market capacity, or scheduled settlement (it only writes the
logistics seam). Only `hire_contractor`/`cancel_contractor_booking` feed
standing. Recorded under M2.

Stage verdict: **fully functional** for the contractor-market path; the
`manage_harvest` crew path has no standing feedback.
