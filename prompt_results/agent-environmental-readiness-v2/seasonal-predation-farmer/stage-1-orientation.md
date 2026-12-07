# Stage 1 — Orientation

Can the agent see the calendar day and season, the predator band, and each herd's exposure, housing and hygiene status?

## What works

- **The clock and season are first-class.** `state.clock` carries day/yearIndex/phase, and the 365-day calendar drives every seeded draw (`lat.md/simulation.md`).
- **A modelled predator band is exposed.** `manage_predation action: 'risk'` returns `predationRiskView(state, seed)`, which for every herd with a predation seam reports `predatorId`, `nightlyRiskPct`, `peakDay`, `daysToPeak`, per-control efficacy, guardian-walk efficacy and uncollected carcasses (`src/farmbench/engine/predation.ts#predationRiskView`, `src/farmbench/tools/registry/predation.ts`).
- **Housing and hygiene are readable.** Herd observations carry `shelterKind`, and `manage_predation action: 'status'` returns bedding condition, pest count, last hygiene day, controls and disposal method for each registered herd.
- **A calendar risk band exists in observation**, `predationRiskBand`, on the herd observation (`src/farmbench/engine/observe.ts`).

## What is broken or missing for an AI agent

- **The two risk surfaces disagree.** `predationRiskBand` in `src/farmbench/tools/registry/foundation.ts` is derived from the *count of past predation events* (`>= 3` → high, `>= 1` → medium, else low), while `manage_predation action: 'risk'` reports the *modelled forward nightly probability*. A herd with zero past events but a peak-season exposure shows `low` in observation and a high nightly risk in the tool. (Medium.)
- **No single orientation view.** The agent must correlate the herd observation, the predation tool's `risk` and `status` payloads, and the calendar itself to build the picture.

## Enabling tools

`manage_predation` (`risk`, `status`), herd observations, `manage_livestock action: shelter` / `microclimate`.

## Key references

- `lat.md/livestock.md`, `lat.md/community-welfare.md`
- `src/farmbench/engine/predation.ts#predationRiskView`
- `src/farmbench/tools/registry/foundation.ts` (`predationRiskBand`)
