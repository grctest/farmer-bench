# 5. Interaction with the enterprise

## Scope

Verify the input's effect reaches yield/quality at the right stage and that
dependent reads consume persisted truth rather than a caller's claimed
application.

## Reality

The persisted record on `field.amendments` is the single source of truth. Every
consumer re-derives the active window from the record and `state.clock`:

- **Yield/quality channel.** `createAgronomySystem`
  (`src/farmbench/engine/agronomy.ts:1879`) multiplies the raw physical-quality
  value by `amendmentUptakeFactor(field, context.completedClock)`, then clamps to
  `[0,1]` (`physicalQuality`). Daily quality is folded into
  `cumulativeQuality` through `dailyQualityProduct` / `seasonQualityIndex` in
  `src/farmbench/engine/phenology.ts`, whose per-crop weights put 0.13 on
  physical quality for corn (0.15 for soybean). Harvest settlement multiplies
  yield potential by `cumulativeQuality` via `biologicalYield`
  (`src/farmbench/engine/yield.ts:27`, used at
  `crop-completion-harvest.ts:753`). So the amendment's effect on yield is
  `(1.12 or 1.05)^(physicalWeight × activeDays / seasonDays)` at most.
- **Water.** `amendmentWaterFactor` (`agronomy.ts:2048`) multiplies
  `waterQuality`; both biological profiles publish `waterHoldingUplift: 0`, so
  the factor stays 1 (no hidden water benefit).
- **Nutrients.** `amendmentNitrogenCreditPerTick`
  (`src/farmbench/engine/crop-nutrients.ts:42`, used at `agronomy.ts:1451`)
  amortises the profile's N credit over `persistenceDays × 4` ticks; both
  biological profiles publish 0 kg/ha, so the credit is 0.
- **Persistence across ticks.** The record lives on `FieldState`; the tick
  copies state through `runTick` and `assertStateInvariants` runs after every
  mutation (`src/farmbench/engine/tick.ts:122`), including the amendment
  invariant (`invariants-extra.ts:566`).
- **Caller cannot forge the effect.** No tool accepts an "applied" flag or rate;
  reads call `amendmentUptakeFactor(field, state.clock)` on the persisted
  records, never on the caller's arguments.
- **Dead treated-seed path (BIO-10).** `applyPlantCompletion` reads
  `plantedSeedLot.seedTreatment` (`crop-completion.ts:1268`) and calls
  `recordPrepaidAmendment` (`crop-completion.ts:1269`). However, no code in
  `src/farmbench/` ever sets `SeedLotState.seedTreatment` (only the type
  declaration at `crop-completion.ts:110` and the read). `order_input` never
  mints a treated seed lot. The only production usage of `seed_treatment` is
  therefore the generic `apply_soil_amendment` tool, not the advertised
  "treated seed lot" path.
- **Prepaid path bypasses the record cap (BIO-2).** `recordPrepaidAmendment`
  (`soil-amendments.ts:440`) appends a record without the
  `records.length >= MAX_AMENDMENTS_PER_FIELD` guard that `applySoilAmendment`
  enforces. That path is currently unreachable (BIO-10), so the defect is
  latent; once a seed-lot writer exists it would allow the invariant to fail at
  dispatch (`invariants-extra.ts:567` throws when >6).

## End-to-end trace (stage 5)

| Gate | Evidence |
|---|---|
| Exposed | Effects are internal to the agronomy/yield path; no separate agent tool needed. |
| Reachable | Any in-window application sets a persisted record. |
| Executed | Agronomy system runs every tick (`createAgronomySystem`); harvest settlement reads the stand's accumulated quality. |
| Effective | `amendmentUptakeFactor` → `physicalQuality` → `dailyQualityProduct` → `cumulativeQuality` → `biologicalYield`. |
| Observable | `get_amendment_status` and observation expose the active multiplied factors; field status shows the same factors. |
| Settled | Yield flows into the harvested lot and its sale value; cost flowed through ledger in stage 2/3. |
| Repeatable | Records expire on their authored `durationDays`; each season re-derives from persisted state. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Amendment uptake multiplies persisted physical quality | `source-verified` | `agronomy.ts:1879`, `soil-amendments.ts#amendmentUptakeFactor` |
| Yield is `potential × cumulativeQuality` | `source-verified` | `yield.ts#biologicalYield`, `crop-completion-harvest.ts:753` |
| Both biological profiles contribute zero water/N credit | `source-verified` | `soil-amendments.ts#AMENDMENT_PROFILES` |
| Effect reads persisted `field.amendments`, not caller args | `source-verified` | `soil-amendments.ts#amendmentUptakeFactor` |
| Treated-seed path has no production writer | `source-verified` | `rg seedTreatment src/` → only `crop-completion.ts:110,1268`; `tests/unit/final-pest-inputs.test.ts:182` fabricates it in a test fixture |
| Prepaid path skips the record cap | `source-verified` | `soil-amendments.ts#recordPrepaidAmendment` |

## Findings

- **BIO-10 (High):** the advertised "applied at planting from a treated seed
  lot" path for `seed_treatment` is dead — no production writer sets
  `seedTreatment`.
- **BIO-4 (Medium):** the realized yield effect is structurally small because
  physical quality carries only 0.13–0.15 of the geometric quality weight; see
  stage 8 for the cost/benefit arithmetic.
- **BIO-2 (Medium, latent):** `recordPrepaidAmendment` bypasses the record cap.

## Verdict (stage 5)

**Partially functional** (source-verified). The effect reaches yield through a
real, persisted channel, but the treated-seed path is dead and the economic
magnitude is weak.
