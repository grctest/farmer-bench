# Findings and fixes - `combine_harvest`

## CJ-A1 - Service economics depend on the shared pool, not on a per-service contract (Low)

- Evidence: `BASE_POOL_CREW_DAYS['combine_harvest'] = 24` and `PEAK_WEEK['combine_harvest'] = 30` are global constants (`src/farmbench/engine/contractor-capacity.ts`); npc demand is a seeded bell curve around the peak (`contractorBookedShare`), so a crowded week can price at the 2.5x ceiling with no per-service negotiation.
- Fix: Document the pool as the sole supply authority (already mostly true) and expose the booked share in the quote so the ceiling is explainable.
- Positive regression: A peak-week quote reports booked share and the ceiling multiple.
- Negative regression: An off-peak quote reports the base rate.

## CJ-A2 - Reputation delta protocol is not published in the tool result (Low)

- Evidence: `adjustReputation` is called in the hire path, but the result data does not state the +2/-3 protocol.
- Fix: Return the reputation delta in the hire result.
- Positive regression: The result names the next tool / delta.
- Negative regression: The cost and crew-day booking remain unchanged.
