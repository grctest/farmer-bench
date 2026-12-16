# Findings and fixes - `trucking`

## CJ-A1 - Service economics depend on the shared pool, not on a per-service contract (Low)

- Evidence: `BASE_POOL_CREW_DAYS['trucking'] = 50` and `PEAK_WEEK['trucking'] = 31` are global constants (`src/farmbench/engine/contractor-capacity.ts`); npc demand is a seeded bell curve around the peak (`contractorBookedShare`), so a crowded week can price at the 2.5x ceiling with no per-service negotiation.
- Fix: Document the pool as the sole supply authority (already mostly true) and expose the booked share in the quote so the ceiling is explainable.
- Positive regression: A peak-week quote reports booked share and the ceiling multiple.
- Negative regression: An off-peak quote reports the base rate.

## CJ-A2 - Recorded-only is honest but easy to mistake for field work (Low)

- Evidence: recorded-only services debit cost and crew-days but move nothing (`hire-contractor.ts:61-65`, `:621-644`), so an agent expecting grain movement sees none.
- Fix: Keep the `recordedOnly` flag and add an explicit next tool (`manage_forage`/`schedule_delivery`/`haul_load`) in the response.
- Positive regression: The result names the next tool / delta.
- Negative regression: The cost and crew-day booking remain unchanged.
