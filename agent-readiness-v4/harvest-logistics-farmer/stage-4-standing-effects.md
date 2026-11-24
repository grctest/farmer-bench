# Stage 4 — Standing effects

Reputation-adjusted contractor capacity must feed back into future bookings.

## Intended behavior

`lat.md/community-welfare` and `lat.md/machinery-labor#Contractor capacity` describe reputation moving available contractor days and rates.

## What works now (source-verified)

- `getCounterpartyReputation(state, 'contractor')` is read in the contractor tools (`src/farmbench/tools/registry/machinery.ts:126,877`), and `reputationAdjustedContractorCapacityPct` exists in `src/farmbench/engine/contractor-capacity.ts`.

## What is broken or missing now

- **HL-6:** no `adjustReputation(..., 'contractor', ...)` call exists (grep-verified); the score stays neutral and `reputationAdjustedContractorCapacityPct` is permanently a 1.0 factor.
- **HL-5:** `manage_harvest crew` does not read the contractor score at all.

## Exact fixes

1. Write reputation on contractor job completion and cancellation (`machinery.ts#hire_contractor`/`cancel_contractor_booking`) and pass it into `bookCustomCrew`; add a two-week regression showing score and next-week capacity move.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
