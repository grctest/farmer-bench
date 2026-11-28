# Stage 6 — Condition (weather–fly–lameness)

## Intent

`lat.md/nutrient-herd-detail.md` intends body condition to drift under unmanaged fly/lameness pressure and the trend to be visible to the agent.

## Verified implementation

- `conditionDrift` (`engine/livestock-reserves.ts:136`) is called by `updateHerd` (`livestock.ts:294`) and consumes the nightly health/deficiency result produced by `herdSufficiency` and `herdDiscipline`. `source-verified`.
- `bcsTrend` (`livestock-depth.ts:44`) derives a bounded slope from `conditionScoreHistory`, appended at night only once seeded (`livestock-tick.ts:1345`). `source-verified`.
- The trend is now observed: `foundation.ts:342` and `animal-care.ts:776,846` publish `bcsTrend`. `source-verified`.

## Verdict

**Works.** Managed and unmanaged herds diverge in condition through the same health penalty that fly/lameness pressure feeds, and the trend is agent-visible. The prior "bcsTrend not observed" finding is resolved.
