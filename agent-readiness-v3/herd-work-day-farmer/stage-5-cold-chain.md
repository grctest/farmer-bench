# Stage 5 — Cold chain

## Intended behavior

`lat.md/livestock-systems.md#Herd-work days` says `advanceHerdWorkNight` warms the fridge
without power, lowering `vaccineEfficacy`, so treatments work only when the chain is
held. `lat.md/machinery-labor.md#Labor` says all nightly domain passes (including herd
work) run on owner-only farms, and `lat.md/land-water.md#Farm utilities` defines grid
power and generator availability. `lat.md/livestock-systems.md#Disease and health` routes
vaccination through `vaccinateHerd`.

## What works now

- The cold chain is real, wired and gating. `checkVaccineFridge` reads `powerAvailable`,
  holds 4 C +/- noise when powered and adds 4 C per unpowered night up to 20 C, incrementing
  `fridgeExcursions` at >= 9 C (`src/farmbench/engine/herd-work.ts:304-325`).
  `advanceHerdWorkNight` runs on every Night via `runNightDomainPasses`
  (`src/farmbench/engine/labor-system.ts:535`, `:553`, called for owner-only at `:595`
  and crewed farms at `:927`).
- `vaccineEfficacy = max(0.5, 1 - excursions * 0.1)`
  (`src/farmbench/engine/herd-work.ts:339-342`) is consumed by `husbandry_task
  action=vaccinate`, which rolls `coldChainRoll < efficacy` and only calls
  `vaccinateHerd` when effective (`src/farmbench/tools/registry/animal-care.ts:256-282`,
  reported at `:458-463`).
- Probe: `report_grid_outage(days=6)` plus night advances moved `fridgeTempC` 4 → 12 →
  20, `fridgeExcursions` 0 → 1 → 4 and `vaccineEfficacy` 1 → 0.9 → 0.6. A subsequent
  `husbandry_task vaccinate` returned `vaccineEfficacy: 0.9, vaccineEffective: false` —
  the degraded chain genuinely prevented a vaccination. Alerts named `herdwork:fridge`
  and surfaced through `buildObservation` (`src/farmbench/engine/observe.ts:939`).
- This is the intact post-v2 fix (HW-11).

## What is broken or missing now

- **HW-12 (Low).** The seam is created only by booking a session: `advanceHerdWorkNight`
  returns `state` unchanged while `extendedSystems.herdWork === undefined`
  (`src/farmbench/engine/herd-work.ts:333`), and `withWork` is first called by
  `scheduleHerdWorkDay` (`:82-87`, `:143-155`). Probe: before any booking,
  `manage_herd_work status` displayed a default healthy fridge even though no Night pass
  was touching it. A health-programme or routine-procedure farmer who never musters gets
  a permanently perfect cold chain. This persona does book sessions, so its chain is
  live, but the tool's status view is misleading before the first booking.
- **HW-13 (Low).** `vaccineEfficacy` floors at 0.5 (`:339-342`), so no amount of warming
  can fully invalidate a vaccine; at worst a vaccinated herd still has a 50% chance of a
  successful course. The persona's "keep the fridge cold" edge is therefore bounded but
  never absolute.
- The fridge roll uses a fixed literal seed `'farmbench'` in the vaccination roll
  (`src/farmbench/tools/registry/animal-care.ts:259-265`) rather than the run seed. This
  is deterministic but does not vary by seed; it is an advisory consistency note, not a
  functional blocker.

## Exact fixes

1. Initialize the `herdWork` seam when the livestock domain is created (or have
   `advanceHerdWorkNight` create it lazily) so power loss always warms a real fridge
   (`src/farmbench/engine/herd-work.ts:328-336`); keep `herdWorkFor`'s read fallback for
   display only.
2. Expose `fridgeTempC`, `fridgeExcursions`, `powerAvailable` and `vaccineEfficacy` in
   the core observation (HW-7 fix), not only through `manage_herd_work status`.
3. If design intends total loss after sustained excursions, lower or remove the 0.5 floor
   at `src/farmbench/engine/herd-work.ts:339-342` and add an invariant range check; pass
   the run seed into the vaccination roll at
   `src/farmbench/tools/registry/animal-care.ts:259-265`.
