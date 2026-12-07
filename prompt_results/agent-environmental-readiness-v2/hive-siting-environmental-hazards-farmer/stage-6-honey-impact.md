# Stage 6 — Honey impact

Do lethal siting hazards reduce colony strength, honey gain and saleable honey?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Indirectly | Through colony state and observation |
| Reachable | Yes | Daily apiary system |
| Executed | Yes | `createApiarySystem` (`bees.ts:971`) |
| Effective | Yes | `sitingHazard` scales nectar and forage |
| Observable | Yes | `sitingHazardFactor`, honey kg/grade in observation |
| Settled | Yes | Colony `honeyKg`, `valueCents` |
| Repeatable | Yes | Deterministic per seed |

## Per-stage trace

- Nectar flow is multiplied by `(1 - sitingHazard)` (`bees.ts:1213-1223`).
- Forage weather is multiplied by `(1 - sitingHazard)` (`bees.ts:1233`).
- Colony health is reduced directly by siting codes (`bees.ts:1260-1272`) and by
  drift health loss (`bees.ts:1253-1258`).
- Lower health feeds honey grade through `honeyGradeFromHiveState` health
  penalty (`apiary-quality.ts:691-709`), and value through `valueCents`
  settlement (`bees.ts:1448`).

## What works

Hazard is compounded through three channels (health, nectar, forage), so a
lethal site measurably reduces honey output and saleable grade. This is a real
implemented loop, not a notice.
