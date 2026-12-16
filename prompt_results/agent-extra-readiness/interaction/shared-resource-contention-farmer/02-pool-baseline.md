# Stage 2 - Pool baseline

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays`
  (contractor-capacity.ts:142-163) is a seeded draw on the `contractors`
  stream keyed by `(yearIndex, weekIndex*7, service, weekIndex)`, so it is
  deterministic per service/week and independent of the farm's bookings.
- It is varied 0.85-1.15 around `BASE_POOL_CREW_DAYS` (contractor-capacity.ts:110-121,
  161-162) and floored at 1.
- `contractorBookedShare` (contractor-capacity.ts:171-196) models NPC demand
  with a seasonal bell around `PEAK_WEEK` (94-107), so the pool the farm sees is
  already partly consumed by neighbours.
- The pool is per service: `contractorPoolCrewDays(seed, service, ...)` - so
  "shared across enterprises" holds only for enterprises that book the same
  service.

## What is broken or missing

- There is no farm-wide crew-day pool; two enterprises booking different
  services (for example combining and spraying) never contend, even though a
  real crew-week is one resource. That is a design choice, but it contradicts the
  prompt's "shared weekly contractor crew-day pool multiple enterprises draw
  from".
- The seeded pool depends on `yearIndex`, so a next-year booking checks this
  year's pool (see stage 6).

## Fix

- Document the per-service scoping in `lat.md/machinery-labor.md#Contractor capacity`,
  or introduce a shared cross-service ceiling that per-service pools draw from.
