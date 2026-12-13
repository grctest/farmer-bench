# Stage 4 - Producer system

Prompt stage 4: trace `createAgronomySystem`; does the producer write the state
(for example trafficability) that the scheduler consumes in the same tick?

## What works

`createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1227-2226`) is a real
tick system named `agronomy` (`1231-1232`). It runs every phase and, per field:

- Resolves the one shared weather read for the completed day from
  `weatherForRunDay` with the seeded RNG (`1234-1243`) and active flood/frost
  events at `completedClock.ticks` (`1244-1254`).
- Settles field water and soil through `settleFieldWeatherAndSoil`
  (`1323-1334`) and applies amendment credit and crop nutrient uptake
  (`1391-1414`).
- Computes trafficability (`1429-1444`):
  - `isTrafficable(cropNutrients.soil)` (`soil.ts:677-679`, which delegates to
    `soilTrafficabilityReason`, `soil.ts:463-474`: frozen below 2 C, otherwise
    saturated at the available-water/WFPS thresholds);
  - or `tileReopensField(...)` when drainage is installed
    (`src/farmbench/engine/tile-drainage.ts:387`);
  - `!floodActive` is a hard gate;
  - a field-level `trafficOverride` forces true.
- Writes the result into the returned field (`trafficable` at `1534`) and
  commits the whole field list into state (`fields: burstStampedFields`,
  `2181-2183`), then runs the grid tick (`2219-2223`).

The write is a genuine mutation, not advice: the next system in the same tick
reads it from state. `machinery` runs after agronomy and consumes the fresh flag
at `src/farmbench/engine/machinery-system.ts:1115`. The flag is also persisted and
read back by tools and observation (stage 1).

Checked nuance: `trafficable` is computed from `cropNutrients.soil` while the
persisted soil is `erodedSoil` (`1504-1512`, `1533`). `applyErosionSoilDebit`
(`soil.ts:1472`) changes organic matter and nutrients, not water or temperature,
so the two agree on the inputs trafficability uses.

## What is broken or missing

1. **The producer runs after its main consumer (SO-01).** Position 4 vs
   scheduler at 3 means the scheduler cannot see this tick's write. The
   producer is correct in isolation; the seam is inverted.

2. **No writer stamp (SO-02).** The field record carries `trafficable` but no
   tick/phase (`src/farmbench/engine/state/field-state.ts:47-48`), so neither
   observation nor tools can date the value.

3. **Skipped fields never refresh (SO-02).** Fields that are energy-use, fully
   committed, pond or conservation-lease return unchanged at
   `agronomy.ts:1301-1308`. Their `trafficable` keeps whatever it was when the
   field left the crop path - potentially a winter `false` for the rest of the
   run - while observation stamps it as current.

4. **The field-level override has no writer (SO-05).** `agronomy.ts:1443` reads
   `field.trafficOverride` through an `as unknown as` cast, but no engine,
   scenario or tool path ever sets it (`grep trafficOverride` over `src/`: the
   only field-level declaration is `field-state.ts:48`; every writer sets the
   *work-order* override). The branch is dead until something writes it.

5. **`trafficable` is not a complete dispatch predicate.** The scheduler also
   blocks on `infrastructureBlocksField` (`scheduler/index.ts:965-968`) and on
   the work-window gate (`623-635`), which this flag does not represent. An
   agent reading only `trafficable` gets a partial answer.

## Fix

- Move the trafficability computation ahead of the scheduler (as a small
  pre-scheduler system) or let the scheduler derive it at read time from the
  same inputs - see `02-canonical-order.md` for why a plain slot swap is not
  safe.
- Stamp `trafficableSourceTick`/`trafficableAsOf` on the field when the value
  is written, or delete the claim from observation.
- For skipped fields, either recompute trafficability anyway (it is cheap) or
  clear/mark the flag as `not-applicable` so it cannot read as fresh.
- Either wire the field-level override from a tool (for example a
  `set_field_traffic_override` action) or remove the cast and the branch.
- Publish one composite dispatch-readiness view (trafficable + infra + work
  window) so the agent sees the same predicate the scheduler uses.
