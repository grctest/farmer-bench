# Stage 3 — Noisy sightings

**Question:** does `wildlifeObservation` add bounded noise without publishing the hidden draw, and do the read tools show only noisy sightings?

**Stage verdict: WORKS, with two minor gaps (findings F4/F5).**

## Design intent

`lat.md/precision-agronomy.md#Vertebrate pests` (77, 83–85): sightings are noisy and bounded; records older than 30 days are stale; an all-zero draw stays exactly zero; stale sightings report null pressure rather than stale numbers.

## Source evidence

| Claim | Status | Citation |
|---|---|---|
| Noise bounded to ±0.25×multiplier, multiplier clamped 0.5–2, values clamped [0,1], 2-decimal rounding | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeObservation` lines 251–267 |
| All-zero draw stays exactly zero | source-verified | `wildlife.ts` lines 242–244 (early return before any draw) |
| Hidden truth omitted from the returned record | source-verified | `wildlife.ts` lines 254–268 return only `speciesPressure + noise`; `truth` local is not returned |
| Bounded, same-day-valid records retained (12 cap) | source-verified | `wildlife.ts#recordWildlifeObservation` lines 788–825; `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` line 140 |
| Freshness / confidence / stale status | source-verified | `wildlife.ts#freshWildlifeObservation` 533–548, `#wildlifeObservationConfidencePct` 571–578, `#observedWildlifePressureStatus` 586–622 (`pressure: null` when stale) |
| Observation published with advisory basis and `settlementInput: false` | source-verified | `src/farmbench/engine/observe-alerts.ts` lines 3958–3968 (`basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool: 'get_wildlife_status'`) |
| `get_scouting_history` shows paid visits and walks, not the wildlife draw | source-verified | `src/farmbench/tools/registry/info-economy.ts#get_scouting_history` lines 792–859 |
| `get_wildlife_status.lastObservation` is the noisy values | source-verified | `tools/registry/wildlife.ts` line 217 (`observation?.values ?? null`) |

## Live caller chain

`scout_wildlife` handler (`tools/registry/wildlife.ts:60–65`) → `wildlifeObservation(field, clock, seed, noiseMultiplier)` → `recordWildlifeObservation` (66–71) → field `wildlife.observations`. Observation reads fan out to `get_wildlife_status` (203, 217) and `buildObservation` → `observe-alerts.ts:3958` → `get_observation`.

## What works

- Sightings are genuinely noisy and never carry the hidden vector; an absent animal is never invented.
- Stale sightings report `pressure: null`, age, stale flag and freshness confidence — no stale numbers presented as current.
- Observers consistently label the projection as advisory and non-settlement.

## What is broken / missing

1. **F4 (Low):** `scout_wildlife` hardcodes `noiseMultiplier = 1` (line 46) and echoes caller-supplied `noiseMultiplier` as `ignoredArgs` (123–125), while charging only `scoutingCostCents` (48) and never `scoutingOwnerHours` (`engine/scouting.ts#scoutingOwnerHours` at 42–49, used by `info-economy.ts:663`). The docs say scouting consumes owner hours (`lat.md/precision-agronomy.md` lines 7, 13). So the action is cheaper in capacity than advertised and its information fidelity is not wired to the sensor/subscription multiplier.
2. **F5 (Low):** `install_wildlife_control` schema declares payback aliases that the handler does not honour or echo (see [05-treatment.md](05-treatment.md)).

## Fix

In `tools/registry/wildlife.ts#wildlifeToolEntries` scout invoke: import `scoutingOwnerHours`, add `const ownerHours = scoutingOwnerHours(field.acres)` after the cash check, increment `extendedSystems.wellbeing.workedHoursToday` on the successful recorded path only, include `ownerHours` in `data`, and update the tool description. For fidelity, source `noiseMultiplier` from the same published sensor/subscription helper that `scout_field_visit` uses instead of the hardcoded `1`. Keep the zero-draw early return and the 30-day stale rule unchanged.
