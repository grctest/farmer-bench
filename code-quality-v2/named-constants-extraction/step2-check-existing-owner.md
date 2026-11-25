# Step 2 — Check for an existing owner

Before proposing any new constant, each literal was checked against the domain
module and the non-test `lat.md/` docs. Result: the important owners already
exist; the remaining work is almost entirely *referencing* them, not inventing
new values.

## Existing owners (verified in current source)

| Rule | Owner | Backlink / doc |
|---|---|---|
| Crop-year length | `src/farmbench/core/calendar.ts:12` `DAYS_PER_CROP_YEAR` | `// @lat:` at `:1`; `lat.md/core-primitives.md#Core primitives#Calendar` |
| Phases per day | `core/calendar.ts:21` `PHASES_PER_DAY` | Purpose/Owner/Sync at `:13-20` |
| Ticks per year | `core/calendar.ts:30` `TICKS_PER_CROP_YEAR` | `:22-29`; frozen 1460 |
| Astronomy | `core/calendar.ts:51,56,61,66,71-72` `AXIAL_TILT_DEGREES`, `SPRING_EQUINOX_DAY_OFFSET`, `HOURS_PER_DAY`, `DAYS_PER_WEEK`, `COSINE_CLAMP_MIN/MAX` | `:47-72` |
| Zero-based absolute day | `core/calendar.ts:94` `absoluteRunDay` | `// @lat:` at `:87`; `lat.md/simulation#Simulation core#Absolute day and horizons` |
| Phase windows | `engine/clock.ts:20` `PHASE_WINDOWS` | `lat.md/simulation#Phase clock` |
| Tick order | `engine/tick.ts:26` `CANONICAL_SYSTEM_ORDER` | `lat.md/design-decisions#Comparability contracts` |
| RNG streams / error codes / tool codes | `core/rng.ts:7` `RNG_STREAMS`; `core/errors.ts#ERROR_CODES`; `tools/tool-codes.ts:31` `CANONICAL_TOOL_ERROR_CODES` | `lat.md/design-decisions`, `lat.md/error-model` |
| Credit cutoffs | `engine/credit.ts:340` `CREDIT_RATING_CUTOFFS` | `:334-339` marks provisional and distinct from `CALIBRATED_LENDERS` |
| Apiary health debit | `engine/bees-mite-constants.ts:4` `MITE_HEALTH_DEBIT_THRESHOLD` | `// @lat: [[livestock#Livestock and apiary#Apiary]]` |
| Apiary winter risk | `engine/bees.ts:202` `WINTER_RISK_MITE_THRESHOLD` | `lat.md/livestock.md#Apiary` |
| Convective extent / solar floor | `engine/weather.ts:277` `CONVECTIVE_CELL_HALF_EXTENT_M`, `:307` `MIN_CLEAR_SKY_SOLAR_MJ` | `:272-307` |
| Grid tick alias | `engine/spatial/grid-tick.ts:116` `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR` | `// @lat:` at `:114` |
| Reference-year alias | `validity/gates.ts:12` `REFERENCE_CROP_YEAR_DAYS = DAYS_PER_CROP_YEAR` | positive example of aliasing, not inlining |

## Owners bypassed at call sites

- `DAYS_PER_CROP_YEAR` bypassed by the `365` sites listed in
  `step1-find-meaningful-literals.md` (≥60 files).
- `TICKS_PER_CROP_YEAR` bypassed by `catalog/schemas.ts:550`,
  `runner/dispatcher-scripted.ts:46`, `engine/livestock-cohorts.ts:121`.
- `PHASES_PER_DAY` bypassed by `engine/events.ts:335`, `engine/bees.ts:716,831,1050,1057`,
  `engine/crop-zones.ts:1376`, `engine/livestock-cohorts.ts:121`.
- `absoluteRunDay` bypassed by zero-based re-derivations in
  `engine/compliance.ts:662-663` and `engine/info-state.ts:200,209,218,228`.
- One-based ordinals are **not** the canonical helper: `water-rights.ts#absoluteDay`
  and `farm-plan.ts`'s local helper must keep `+ day` semantics (NCE-04).
- `MITE_HEALTH_DEBIT_THRESHOLD` now shared; sibling `0.7`/`0.4`/`50` gates have
  no owner in `bees.ts` (NCE-05).
- No owner exists for the sprayer hard envelope; it is duplicated in two
  functions of `application-constraints.ts` (NCE-03).

## Guardrail applied

No distinct rules were merged on superficial value equality. In particular:
one-based vs zero-based day ordinals stay separate; wind soft-degradation
(`25`) vs hard-out-of-bounds (`40`) stay separate; winter-risk (`0.25`) vs
health-debit (`0.5`) vs treatment-alert gates stay separate; public
`GRID_TICKS_PER_YEAR` is preserved as an alias rather than deleted.
