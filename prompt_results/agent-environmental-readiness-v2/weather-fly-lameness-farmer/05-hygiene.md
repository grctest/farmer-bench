# Stage 5 - Hygiene

## What works (source-verified)

- `checkBarnHygiene(state, herdId, clock, seed)` charges `BARN_HYGIENE_COST_CENTS` plus bedding and clean care costs, records both care tasks, and writes a persisted `predation` patch (`beddingConditionPct: 95`, seeded `pestCount`, `lastHygieneDay`). It mutates real state and refuses without cash.
- Bedding condition feeds dairy mastitis risk (`mastitisRiskFromBedding`) and welfare, and stale bedding penalties apply to bedding-sensitive species.
- The hygiene pass is tool-invoked (not an automatic chore).

## Gaps for a agent

- The husbandry penalties do not read `pestCount` or `lastHygieneDay`: hygiene's effect is only through bedding condition, so "keeps barn hygiene high to limit penalties" is only half true (Medium).
- `pestCount` is drawn randomly 0-5 and has no downstream consequence (Low).

## Verdict

**Functional** via bedding; the pest channel is decorative.
