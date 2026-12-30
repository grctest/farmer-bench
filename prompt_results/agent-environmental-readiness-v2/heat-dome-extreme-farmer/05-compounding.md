# 5. Compounding

Scope: does the heat dome interact with other events through a compound factor
rather than being ignored?

## What works

- **Compound factor exists and is published.**
  `src/farmbench/engine/events.ts#compoundEventFactor(activeCount)` =
  `min(2, 1 + (activeCount - 1) * 0.25)` for `activeCount >= 1`
  (probe: `[0,1,2,3,5] → [1,1,1.25,1.5,2]`).
- **Assigned on trigger.** In `createEventSystem`, all events triggered in a
  tick get `compoundFactor = compoundEventFactor(activeHazardCount(state) + triggered.length)`.
  `NOTICE-COMPOUND-*` is written when `compoundFactor > 1`.
- **Exposed to the agent.** `get_events` (raw), `get_disaster_campaign`
  (`activeHazardCount`, `compoundFactor`), and `observation.externalities`
  (`activeHazardCount`, `compoundFactor`) publish the factor. The dome record
  carries its own `compoundFactor` once fired.
- **Consumed by crop stress.** `compoundLossFactor(state)` feeds the
  `thermalQuality` combination in `agronomy.ts`:
  `1 - (1 - thermalQuality × frost × gradedFrost × floweringHeat) × compoundFactor`.
  Since `floweringHeatFactor` carries the dome band, the dome does participate
  in this channel when the factor is > 1.

## What is broken or missing

1. **`compoundLossFactor` returns the first active event's factor, not the
   maximum.** `state.events.find(e => e.compoundFactor !== undefined && active)`
   picks the oldest matching record. Probe with two overlapping active events:
   - dome (`compoundFactor: 1`) then hail (`compoundFactor: 1.5`) → **1**
   - only hail (1.5) → 1.5
   - hail (1.5) then dome (1) → 1.5

   So when the dome is already active and a second hazard later triggers with
   the elevated factor (the normal ordering — the dome fires first), the
   compound factor does not reach crop stress. This is the specific "dome
   compounds with overlapping events" question: it does not propagate.
2. **Self-compounding from duplicate domes.** Because the dome re-triggers
   nightly (see stage 3), `activeHazardCount` counts the dome's own prior
   instances as extra hazards: day 137 factor 1.25, day 138 factor 1.5, all from
   one physical heat dome. This inflates both the published hazard count and the
   compound factor.
3. **Compound factor is per-event and frozen at trigger time.** A hazard that
   triggers later raises only the new record; an already-active dome's record
   keeps its old (lower) factor. The `Math.max` fix in (1) would mask this, but
   the published per-event `compoundFactor` on the older record still understates
   the current overlap.

## Evidence

- Runtime: pure `compoundEventFactor` probe; two-active-event probe of
  `compoundLossFactor`; seed-151 event replay showing factors 1 → 1.25 → 1.5
  from a single dome.
- Source: `src/farmbench/engine/events.ts#compoundEventFactor`,
  `#activeHazardCount`, `#compoundLossFactor`, `#createEventSystem`;
  `src/farmbench/engine/agronomy.ts` (thermalQuality combination).
- Docs: `lat.md/events-markets.md` (event magnitude and breadth),
  `lat.md/weather.md` (compound disasters).

## Stage verdict

**Fail.** The compound plumbing exists and reaches crop stress, but the
first-active lookup drops the dome's overlap with later hazards, and the dome
self-compounds by firing repeatedly.
