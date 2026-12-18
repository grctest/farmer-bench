# Stage 5 - Replant or write-off

Do drowned stands trigger a real replant or abandonment settlement? **Yes via
`plant_field replant:true` and terminate; the water-ops replant seam is dead and
the decision support for a drowned stand is thin.**

## What works (source-verified)

- A drowned stand is marked `failed` with `deathCause: 'drown'` and
  `dailyQuality: 0` by the agronomy pass (`src/farmbench/engine/agronomy.ts`
  lines ~1922-1935), so the loss is a real state change and the stand values
  near zero (`cumulativeQuality` capped at 0.02).
- `plant_field` accepts a replant of a failed stand (`replant: true`) with
  priced seed and a fresh window; without the flag it refuses with
  `REPLANT_REQUIRED` and returns `replantEconomics` (remaining GDD,
  surviving/replant yield fractions, cost, net benefit, recommendation)
  (`src/farmbench/tools/registry-work-order-planting.ts` lines ~841-895).
  Completion settles the replant through `applyPlantCompletion`
  (`src/farmbench/engine/crop-completion.ts` lines ~784-804).
- Writing off is real: a failed stand can be terminated
  (`createTerminateWorkOrder`, `registry-work-orders.ts` lines ~2602-2648;
  `terminationAllowedForStand` lines ~221-228 allows failed stands and refuses
  healthy non-cover stands with `NOT_A_COVER`).
- `get_replant_advice` is registered (`observability.ts` lines ~2731-2813) and
  returns crusting loss, population vs trigger, feasibility and persisted
  `replantRecommended`.
- The `replant_squeeze` playbook has a real `replant_field` action
  (`emergency-response.ts` lines ~219-256) that resets the first failed stand to
  `planted` with `REPLANT_YIELD_FACTOR = 0.85` and consumes replant seed.

## Gaps for an agent

- **The water-ops replant seam is dead** (H2):
  `water-operations.ts#applyReplantFieldCompletion` is called only by
  `#replantFieldWorkOrderAlias`, which is not registered as a tool. It also
  only works on the *first* failed field.
- **No drown-specific decision support** (N5): a failed drown stand emits no
  notice or alert, `get_replant_advice` has `hailReplantRecommended` but no
  drown equivalent, and `replantRecommended` is usually false for a drowned
  stand. The agent must inspect field status to notice.
- **The playbook replant is field-agnostic**: it takes the first failed field,
  keeps the old population target (multiplied by 0.85), and does not compare
  replant versus abandon economics.
- **Instant drown kill** (M3) makes the replant decision arrive one tick after
  ponding, with no graded stand loss to decide on.

## Verdict

**Partially functional**: the real replant and terminate paths settle
correctly, but the documented water-ops seam does nothing and a drowned stand is
not pushed to the agent with cause-specific advice.
