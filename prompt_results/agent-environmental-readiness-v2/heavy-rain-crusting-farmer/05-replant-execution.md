# Stage 5 - Replant execution

## What works (source-verified)

- `plant_field` accepts `replant: true` (`registry-work-order-planting.ts` lines
  786-800): a failed stand is replantable, a non-failed stand carrying
  `stand.replantRecommended` also counts as a replant request, and a replant
  books a fresh planting order with `replantEconomics(...)` (surviving-stand
  fraction and replant yield fraction from `replantAssumptionsFor`).
- Zoned replant is honoured too (`replantRequested` at lines 1770-1773 and the
  effect data at 2091), so a zone-scoped order can replant a thinned zone.
- The replant-squeeze incident playbook (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`)
  offers `get_replant_advice` (600c), `order_seed` (2,200c) and `replant_field`
  (3,200c) actions. `#applyPlaybookAssetEffect` mints a `seed-replant-<year>-<day>-<crop>`
  lot of `REPLANT_SEED_UNITS` (100 kg) on `order_seed`, and on `replant_field`
  resets the stand (`stage: 'planted'`, `gddAccrued: 0`, `cumulativeQuality: REPLANT_YIELD_FACTOR`
  = 0.85, `populationFactor *= 0.85`) and decrements the seed lot.
- Second-pass seed and labour cost are real: dispatch posts seed expense once
  per bound order (`scheduler/index.ts#runScheduler`), and the replant order
  consumes machine/operator capacity like any other order.

## Gaps for an agent

- `applyPlaybookAssetEffect` for `replant_squeeze` chooses the *first* failed
  stand field, not the field named by the incident, and consumes *any*
  `seed-replant-` lot (Low). With several failed fields the wrong stand can be
  replanted.
- `REPLANT_SEED_UNITS` is a flat 100 kg regardless of acres or crop, and the
  incident path does not check that a `seed-replant-` lot exists before
  resetting the stand (the map simply finds nothing) (Low).
- Replant resets `plantingDay`/`plantingYear` but keeps the previous
  `targetPlantsPerAcre`, while multiplying `populationFactor` by 0.85: the
  stand's target does not move, so it can remain below the trigger immediately
  after replanting and keep advising another replant (Low).

## Verdict

**Reachable and functional** through the normal planting tool; the incident
playbook is a coarser, field-agnostic second path.
