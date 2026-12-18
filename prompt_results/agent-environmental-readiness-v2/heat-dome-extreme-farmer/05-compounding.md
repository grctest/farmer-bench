# Stage 5 - Compounding

## What works (source-verified)

- `src/farmbench/engine/events.ts#activeHazardCount` counts overlapping active
  hazards and de-duplicates campaign steps by campaign/kind/start day
  (lines 1397-1426).
- `#compoundEventFactor(activeCount)` returns `min(2, 1 + (count - 1) * 0.25)`
  for more than one hazard (1444-1450), and the factor is stamped onto newly
  created events (917-923).
- `#compoundLossFactor(state)` reads an active event's stamped factor clamped
  to `[1, 2]` (1428-1441), and the agronomy quality fold consumes it
  (`agronomy.ts`, lines 1620 and 2020-2032).
- Compound disaster campaigns (`COMPOUND_DISASTER_CAMPAIGNS`) can stage
  multi-hazard sequences including a heat step (events.ts:874-915), and
  `get_disaster_campaign` publishes the overlap count and factor
  (`tools/registry/events.ts`, lines 222-233).

## Gaps for an agent

- **The factor is read from one event's stamp, not recomputed from the live
  overlap** (old L2, still present). The first active event with a stamp wins,
  so the applied factor depends on event ordering and can be stale when a
  hazard starts after it was stamped.
- **Duplicate domes inflate the overlap.** Because a multi-day streak creates a
  new dome each Night (N1), `activeHazardCount` can reach 4-6 from domes alone
  and later domes are stamped up to 2x. The applied `compoundLossFactor` may
  still return the oldest dome's lower stamp, so the observation and the
  settlement disagree.
- **Two `activeHazardCount` authorities.** `projectExternalities` publishes
  `currentActiveEvents.length + open incidents` (`observe-views.ts`, lines
  2154-2156), while `get_disaster_campaign` uses the engine helper above. The
  same field name can report different numbers (N14).
- The dome's own pollination band is not itself compounded; only the stamped
  factor reaches the quality fold. That is acceptable if the stamp is correct,
  but it makes the stamp bugs above more consequential.

## Verdict

**Functional in mechanism, order-dependent and duplicate-sensitive in
practice.** No runtime probe was run.
