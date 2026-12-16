# Stage 5 - Compounding

## What works (source-verified)

- `src/farmbench/engine/events.ts#activeHazardCount` counts overlapping active events, and `#compoundEventFactor(activeCount)`
  returns `min(2, 1 + (count - 1) * 0.25)` for more than one hazard. It is
  stamped onto newly created events (line 918) as `compoundFactor`.
- `#compoundLossFactor(state)` reads the first active event's stamped factor
  clamped to `[1, 2]`, and the agronomy quality fold consumes it
  (`agronomy.ts` line 2030).
- Compound disaster campaigns (`COMPOUND_DISASTER_CAMPAIGNS`) can stage
  multi-hazard sequences, including a heat step (events.ts line 906).

## Gaps for an agent

- Compounding is applied from *one* event's stamp (the first active event with a
  factor), not recomputed from the current overlap, so the factor depends on
  event ordering and can be stale if events start after it was stamped (Low).
- The dome's own polling-loss band is not compounded; only the stamped factor
  reaches the quality fold (Low, related to stage 4).

## Verdict

**Functional**: overlapping hazards do amplify loss, bounded at 2x.
