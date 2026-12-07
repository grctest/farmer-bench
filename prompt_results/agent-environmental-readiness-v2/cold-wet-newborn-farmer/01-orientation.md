# Stage 1 — Orientation

Does the agent see exposure versus protection: rain and cold forecast, young-stock counts, bedding status, brooder/creep inventory?

## What works

- The observation view resolves regime-aware weather (`src/farmbench/engine/observe-views.ts:2870`) and publishes `tMinC`, `precipMm`, wind and humidity (`:1719-1741`).
- Herd status publishes newborn head, bedding dry/stale flags, and cold-wet risk (`observe-views.ts:2598-2631`), and wind chill/cold danger (`:2558-2569`).
- Newborn cold-wet alerts are emitted with an enabling tool (`src/farmbench/engine/observe-alerts.ts:1637-1663`).
- Brooder temperature and creep warmth are persisted herd seams (`state/herd-state.ts:314-315`, `:79`), validated by invariants (`state/invariants-foundation.ts:265-268`).

## What is missing or weak

- The orientation read does not publish which protection is *active* versus merely recorded: creep warmth is a boolean, brooder temperature is a number, and there is no coverage summary (head protected / head exposed).
- Bedding freshness on the observation surface disagrees with the husbandry surface (see [03-bedding-dry-zones.md](03-bedding-dry-zones.md)).
- Young-stock counts are herd aggregates (`newbornHead`, `colostrum.newborns`); tracked cohorts/individuals are not rolled into a per-cohort exposure view on this surface.

## Evidence

- `src/farmbench/engine/observe-views.ts:2598`
- `src/farmbench/engine/observe-alerts.ts:1637`
- `src/farmbench/engine/state/herd-state.ts:79`, `:314`
