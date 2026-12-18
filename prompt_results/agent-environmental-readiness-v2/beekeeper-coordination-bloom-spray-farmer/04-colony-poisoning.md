# Stage 4 - Colony poisoning

Evidence: source-verified unless labelled. No runtime probe was run.

## What works

- `createApiarySystem` (`src/farmbench/engine/bees.ts` lines 1052+) reads the
  active/just-completed spray order (lines 1082-1089), computes per-colony drift
  exposure (lines 1196-1208) and rolls the catalog
  `spray_drift_exposure_probability` with a colony/phase-keyed RNG
  (lines 1209-1231).
- A successful exposure deducts `spray_drift_health_loss_points` from real colony
  health (`updateColony` result applied at lines 1345-1350) and stamps
  `lastDriftExposureOrdinal` so a colony is hit at most once per day (persisted
  at lines 1521-1523).
- Honey gain is a function of population and health
  (`updateColony`, lines 410-439), so poisoning reaches honey quantity.
- A notice suppresses the exposure entirely (`coordinated`, lines 1193-1216).
- Bloom-adjacent siting is priced: `sitingHazard` cuts nectar flow
  (lines 1290-1302, 1325) and a siting health cost is applied
  (lines 1352-1367).
- The harvest bee-hazard factor is applied to crop yield
  (`src/farmbench/engine/crop-completion-harvest.ts` lines 1229-1236).

## What is broken

- **Per-phase exposure roll.** The dedupe ordinal is only written on success, so
  four phases a day each roll 10% - an effective ~34% daily probability instead of
  the catalog 10% (`bees.ts` lines 1209-1231; `apiary.json` lines 29-30)
  (Medium N2).
- **No hive-distance term.** Exposure is driven by placement standoff, not the
  hive's field, so any colony can be exposed to any spray (Medium N1).
- **Only the first spray order is processed** (`bees.ts` lines 1082-1089)
  (Low N6).
- **No cause marker on colony death.** Health can reach zero from drift, but the
  apiary entry carries no `deathCause`; the agent only sees a generic "no live
  population" alert (`bees.ts` lines 852-862) (Low L2, still present).
- **No settlement readout of the roll.** The agent never sees which colony was
  exposed, by how much, or from which order; only a `BEEKEEPER_FALLOUT` notice
  when the fallout branch fires (`bees.ts` lines 2016-2031).

## Fix

Stamp the attempted day before the roll (or remove `phase` from the drift RNG
coordinate); pass hive-field geometry into exposure; aggregate all active spray
orders; stamp `deathCause: 'spray_drift'` when drift kills a colony; publish a
per-colony exposure row (exposure, product, order id, health delta) in the
observation.

## Verdict

**Functional for colony health and honey quantity**, but the probability is
mis-calibrated (4x), adjacency is not real, and the damage is hard to attribute
after the fact.
