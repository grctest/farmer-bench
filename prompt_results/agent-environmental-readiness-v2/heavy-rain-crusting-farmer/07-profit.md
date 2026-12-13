# Stage 7 - Profit

Does a fixed-seed 365-day year reward avoiding or replanting crusting, or is
emergence loss cosmetic?

## Evidence

- `committed-artifact`: the published scripted-year reference is unprofitable
  on seeds 1-3 (`README.md`; `docs/reference/scripted-year-baseline.json`), so
  there is no committed profitable baseline against which a crust strategy can
  be shown to pay.
- `source-verified`: the replant path charges a real seed and work-order cost
  (`provisionalCropSeedCostCents` in the `REPLANT_REQUIRED` quote,
  `src/farmbench/tools/registry-work-order-planting.ts:803-808`) while the
  avoided loss is only the diluted one-day quality term (see
  `06-stand-recovery.md`). On the current settlement math a replant is likely
  to cost more than the crust penalty it avoids unless the fresh stand's
  population is materially better.
- `not re-probed`: no fixed-seed year was run, so no measured profit delta
  exists for a crusted versus replanted versus ignored field.

## Verdict

Inconclusive, leaning negative. The decision is economically inverted: the
agent is asked to pay for a replant to avoid a penalty that is not actually
settled. Until emergence loss reaches the harvested population, a crust
strategy cannot reliably turn a profit, and the reference year's unprofitable
baseline means even a correct strategy is not guaranteed to be net positive.

## What would make it measurable

1. Persist crust survival into the stand's yield population (finding H-2).
2. Re-run a fixed seed with three policies - ignore, replant at trigger, and
   delayed replant - and compare NAV. That run is outside this source-only
   audit.
