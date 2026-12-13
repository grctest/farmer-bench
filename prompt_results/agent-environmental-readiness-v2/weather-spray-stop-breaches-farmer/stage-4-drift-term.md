# Stage 4 - Drift term: does deposition physically cause violations?

## What works (source-verified)

- `driftDepositionFactor` is real geometry: it computes the bearing from source to target, tapers with cos^2 alignment to the wind direction, decays with distance (bounded by a max distance), scales with wind (`0.4 + 0.6 * min(1, windMs/12)`), and returns 0 inside the buffer
  (`src/farmbench/engine/weather.ts#driftDepositionFactor`).
- The spray completion path resolves the field's drift factor and uses it for efficacy and complaint odds (`src/farmbench/engine/crop-operations.ts`), the neighbour complaint path recomputes exposure per neighbour from geometry and seeds the complaint roll (`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`), and the bee path uses the same deposition for pollinator exposure (`src/farmbench/engine/bees.ts`).
- Ticket precision adjusts complaint probability: complete + read-back halves it, specified quarters it, vague tickets add rework hours (`src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm`, `#sprayTicketDriftMultiplier`).
- `sprayDriftDecision` is the single hold/proceed authority shared with the community path (`src/farmbench/engine/application-constraints.ts#sprayDriftDecision`).

## What is broken or missing

- The drift geometry uses the seeded spray-pass geometry, so the deposition is deterministic per order/field/day but not tied to the same weather record as the stop check (both derive from seed and day, but through different helpers).
- The complaint `magnitude` passed to `recordDriftComplaint` is its own `sprayComplaintMagnitude`, separate from the deposition factor, so the priced complaint and the physical exposure are not one number.
- A drift complaint is filed only if the neighbour is drift-exposed and the seeded roll hits; there is no observation of the per-neighbour exposure before spraying.

## How to fix

1. Use one weather/geometry record for stop checks and drift deposition.
2. Derive the complaint magnitude from the deposition factor so the price matches the physics.
3. Publish a pre-spray per-neighbour drift preview with the buffer and wind.

## Note

The drift mechanism is real (source-verified); this stage's gap is consistency, not absence.
