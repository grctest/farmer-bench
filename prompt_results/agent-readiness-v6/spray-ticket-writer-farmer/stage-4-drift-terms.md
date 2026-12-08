# Stage 4 — Drift terms

`get_spray_stop_status` and completed-order settlement through field weather, wind-scaled setback, downwind deposition, ticket buffer, read-back and neighbour complaints.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_spray_stop_status`; ticket fields on `spray_field` |
| Reachable | Pass | no availability predicate |
| Executed | Pass | `applySprayDriftComplaints` called at completion with `ticketMultiplier` (`crop-operations.ts:1190-1198`) |
| Effective | Pass | complete + confirmed read-back halves odds (0.5); complete or specific 0.75; vague uses `VAGUE_HOURS_MULTIPLIER` (`spray-ticket-terms.ts:169-185`) |
| Observable | Pass | complaint notices `SPRAY_DRIFT_COMPLAINT` |
| Settled | Pass | complaints persisted on neighbours once per `NOTICE-SPRAY-DRIFT-*` id |
| Repeatable | Pass | seeded `weather` stream per order/neighbour |

## Per-stage trace

- **Tool / schema:** ticket fields at `spray_field`; read at `get_spray_stop_status`.
- **Registration / availability:** field-work and observability registries.
- **Handler:** `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts`), `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:342`).
- **Engine mutation:** neighbour complaint/standing; notices; field spray residue.
- **Scheduler / Night caller:** completion path; `communityComplaintsNight` (`finance/lifecycle-night.ts:20`).
- **Persisted state / invariants:** neighbour complaints/standing, notices, field history.
- **Observation / alert:** drift alert with `enablingTool`.
- **Ledger / NAV:** standing multiplier prices later sprays; complaint consequences at Night.
- **Source symbols:** `[[src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier]]`, `[[src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm]]`, `[[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]]`, `[[src/farmbench/engine/weather.ts#driftSetbackDistanceM]]`, `[[src/farmbench/engine/weather.ts#driftDepositionFactor]]`.
- **Evidence class:** source-verified.

## Key observations

- Complete tickets do reduce persisted drift exposure versus vague/blank tickets (0.5/0.75/1.0/1.5 multipliers; vague uses `VAGUE_HOURS_MULTIPLIER = 1.5`, `task-assignments.ts:202`) at the live completion call.
- The read-back's `day` and `operatorId` are parsed but completeness only checks the `confirmed` boolean (`spray-ticket-terms.ts:106-108`, `:500-520`); a read-back that claims confirmation with a wrong day or operator receives the full 0.5 benefit (finding T-3).
- `bufferM` from the ticket is used as the base setback (`crop-interventions.ts:360-363`), so a caller can set a large buffer to reduce deposit and a small buffer to increase exposure; it is validated only as finite and non-negative.

**Stage verdict: Partially functional.**
