# Stage 5 — Neighbour exposure: does downwind distance and direction drive a complaint signal?

**Yes, in the engine.** Downwind geometry drives a seeded complaint roll and real notices. The signals are continuous in wind, direction and distance, but they are invisible to the agent, neighbour bearing is cardinal-only, and the dedicated "risk" helpers are dead code.

## What works

- `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:215-292`) is the live exposure engine. It rebuilds weather at the application day (`:228-233`), takes the label buffer (`:234`), derives a deterministic field centroid with `fieldLocationFromId` (`:235`), and loops over sensitive/beekeeper/water-body/town neighbours (`:246-254`).
- Geometry is real: neighbour distance `distanceM = max(1, distanceKm*1000)` and bearing → `targetM` (`:255-260`), then `driftDepositionFactor({ windMs, windDirectionDeg, sourceM, targetM, bufferM, maxDistanceM })` (`:261-268`). Only downwind, outside-buffer neighbours get a nonzero factor. [[lat.md/weather#Field weather]]
- The complaint is continuous, not a binary gate: a seeded roll is compared to `min(1, factor * 1.5 * driftCover)` (`:270-277`), where `driftCover = sprayGuardCoverFactor(...)` halves odds for a same-day `spray_guard` assignment (`:238-242`). A successful roll calls `recordNeighbourComplaint` and posts a deduplicated `SPRAY_DRIFT_COMPLAINT` notice (`:278-290`). [[lat.md/community-welfare#Community standing]]
- A second complaint channel exists: `applyCommunityComplaintEvents` (`community.ts:289-335`) runs on the Night pass (`finance/lifecycle-night.ts:16-22`) and consumes scripted `neighbour_drift_complaint`/`*_odour_*`/`*_runoff_*` events (id mapping at `community.ts:270-283`; magnitude band at `events-breadth.ts:40`). It also mutates standing exactly once per event via a notice guard. [[lat.md/events-markets#Event magnitude and breadth]]

## What is broken or missing for an AI agent

- **F-03 — the exposure signal has no read surface.** Neither `driftDepositionFactor`'s output nor any complaint-probability value is stored on field/neighbour state or projected into `buildObservation` (no `drift`/`complaint` strings in `observe.ts`). The agent cannot see which neighbour is at risk before spraying or that a complaint happened because of its drift, beyond a raw notice.
- **F-02 — `driftComplaintRisk` is dead and ignores wind entirely.** `src/farmbench/engine/community.ts#driftComplaintRisk:215-231` returns a 0–0.9 number from static neighbour attributes only: it sums fixed increments for `water_body` (0.15/0.05), `sensitiveCrop`/`beekeeper` (0.2/0.08) and `town` (0.1/0.03) using coarse distance buckets (`distanceKm <= 1/2/3`). It takes no wind speed and no wind direction, so it is neither continuous in wind nor in distance — exactly what the lens forbids. It has **zero callers** in `src/`. [[lat.md/community-welfare#Community standing]]
- **F-09 — neighbour bearing is cardinal-only.** `BEARING_DEG` maps only `north/east/south/west` (`crop-interventions.ts:203-208`), and `createNeighbourState` stores `bearing` as that enum (`community.ts:77-107`). The precise downwind alignment gate is therefore quantised to four directions; a neighbour 10° off cardinal is treated as exactly on it.
- **F-05 — exposure uses a different weather day than the label gate.** `applySprayDriftComplaints` reads `appliedAt` from `order.lastProgressTick` (`crop-interventions.ts:224-233`), while the hold decision (stage 4) reads `state.clock.day` at creation.
- **F-07 — the stop ticket that would mitigate exposure is dead.** A complete spray ticket with confirmed read-back halves drift odds (`SPRAY_TICKET_COMPLETE_DRIFT_FACTOR = 0.5`, `spray-ticket-terms.ts:43`), but `applySprayTicketDriftTerm`/`sprayTicketDriftMultiplier` (`:148-194`) are never called, so ticket precision cannot change realized exposure.

## How to fix

1. Persist `driftExposureByNeighbour[{neighbourId, depositionFactor, complaintProbability}]` on the completed spray order / field and project a `drift` alert in `buildObservation` naming the exposed neighbour and the safer wind window.
2. Retire `driftComplaintRisk` (`community.ts:215-231`) or reimplement it with the same wind/direction/distance geometry as `applySprayDriftComplaints`; delete the `recordComplaint` alias (`:267`) if it has no users. Keep one continuous risk function.
3. Replace cardinal `bearing` with a degree-valued neighbour bearing (or compute from neighbour coordinates) so `driftDepositionFactor`'s 60° alignment lobe has real resolution.
4. Pass a single resolved weather day into the label check, settlement and complaint helpers so exposure and the hold decision use the same wind.
5. Wire `applySprayTicketDriftTerm` into `applySprayDriftComplaints` so a precise, read-back-confirmed ticket actually halves the complaint probability instead of being inert metadata.

## Evidence

`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:215-292` (geometry `:255-268`, roll `:270-277`, mutation `:278-290`); `src/farmbench/engine/community.ts#driftComplaintRisk:215-231` (no callers), `#recordNeighbourComplaint:196-209`, `#applyCommunityComplaintEvents:289-335`; `src/farmbench/engine/finance/lifecycle-night.ts:16-22`; `src/farmbench/engine/events-breadth.ts:40`; `src/farmbench/engine/spray-ticket-terms.ts:43,148-194` (dead). [[lat.md/community-welfare#Community standing]] [[lat.md/weather#Field weather]]
