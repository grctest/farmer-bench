# Findings and fixes - beekeeper coordination and bloom spray

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. The bee-hazard yield factor is a flat boolean

- Evidence: `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor({sprayedAtBloom, coloniesForaging})`
  returns `0.88` or `1`; the caller
  (`src/farmbench/engine/crop-completion-harvest.ts` lines 260-280) does derive
  `coloniesForaging` from live apiary state, but the factor collapses it to a
  boolean and ignores toxicity, colony count and exposure. The prompt's caveat
  records this.
- Fix: grade it by foraging colony share, product mode/toxicity and drift
  exposure; stamp the inputs on the harvest explain block.

### M2. Pollinator notice is free, field-wide and condition-free

- Evidence: `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` writes a
  record at `costCents: 0`; `#pollinatorNoticeActive` matches by field/year only,
  and `bees.ts` uses it to suppress all damage for every hive on that field.
- Fix: charge a coordination cost, require a low-drift window and least-toxic
  product for the notice to count, and scope it to named colonies.

### M3. The label gate trusts a caller-supplied `coloniesForaging`

- Evidence: `src/farmbench/engine/application-constraints.ts#pollinatorAllowed(label, conditions)`
  reads `conditions.coloniesForaging`; the model exists in apiary state.
- Fix: resolve it from `state.apiary` inside the spray booking path (the harvest
  path already does).

## Low

### L1. Bee drift exposure is not published before the spray

- Fix: show `driftExposure` per hive in the spray preview data.

### L2. Colony spray death has no cause marker

- Fix: stamp `deathCause: 'spray_drift'` when health loss from drift kills the colony.

## Checked and working

- `pollinatorAllowed` is enforced inside `checkApplicationLabel` (priced under the default policy, hard-blocked in strict mode) with canonical reason codes.
- `driftOffTarget` uses the canonical mph conversion and directional logic.
- Drift exposure damages real colony health and is deduped per colony-day.
- `beekeeperFallout` docks 12 standing points and the standing feeds terms.
- The pollinator notice is persisted, read by the tick and the booking result, and really suppresses damage - coordination is not notice-only.
