# Stage 6 — Predation and pasture

## Intended behaviour

The agent opts the flock into predation, installs priced controls (including a
guardian dog), runs barn hygiene, rotates/rests paddocks, respects stocking
density, and budgets hay. Design intent:
- `lat.md/livestock-systems.md#Predation and barn hygiene` — `registerPredation`,
  `predationRisk`, `advancePredationNight`, `installPredatorControl`,
  `checkBarnHygiene`.
- `lat.md/livestock-systems.md#Housing and grazing` — `checkRotation`,
  `grazePaddock`, `PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`,
  `stockingDensityAuHa`, `overstockingConditionPenalty`.
- `lat.md/community-welfare.md#Housing and pasture` — housing type and stocking
  pressure set health and predation bands.
- `lat.md/crops.md#Forage enterprise` — `setForageBudget` and `forageCoverDays`
  support a home-grown feed budget.

## What works now (verified)

- `manage_predation` is fully live. Seed-1 probe: `register` → `OK`;
  `install {controlId:'guardian_dog'}` → `OK PRED-CTRL-H-002-0`;
  `install {controlId:'trap',permit:false}` → `PERMIT_REQUIRED` (the gate works);
  `hygiene` → `OK`; `status` showed the installed control with `conditionPct 100`.
- **N2 FIXED:** the tool description now enumerates valid `controlId` values
  (`electric_fence, night_penning, guardian_dog, lighting, trap`) and states that
  only `trap` needs `permit:true`
  (`src/farmbench/tools/registry/predation.ts:29`). `controlId` and `permit` are
  in the advertised schema (verified via `providerVisibleTools('M')`).
- **F9 FIXED:** `overstockingConditionPenalty` is now *deducted* from health in
  `adjustedHealthPct` (`src/farmbench/engine/livestock-tick.ts:251`), and the
  sustainable stocking rate is per species via
  `SUSTAINABLE_AU_PER_HA[herd.speciesId] ?? 2` (`livestock-tick.ts:586-590`).
  Overstocking mortality is also live (`:591-594`).
- **F8 partially FIXED:** `check_rotation` and `graze_paddock` tools are registered
  (`src/farmbench/tools/registry/housing.ts:587-609`) and wired to the real engine
  functions (`grazing.ts:209,335`); `rotate_pasture` now calls `checkRotation`
  and `grazePaddock` instead of hand-rolling a rest-free graze
  (`housing.ts:383-439`). The 21-day rest and 8 cm residual gates are enforced
  (`src/farmbench/engine/grazing.ts:79,81,364-368`).
- Field-level pasture works: `manage_pasture action:'assign'` sets
  `field.pastureAcres` (`src/farmbench/tools/registry/field-work.ts:1037-1069`),
  which the livestock tick converts into `pastureFeedKgPerHead`.

## What is broken or missing now

- **F8 / N4 (S2, still-open — evolved):** a standard opening has `paddocks: []`
  (seed-1 probe: `PADDOCKCOUNT 0`), and no tool creates a paddock — the only
  writers of `state.paddocks` are `rotate_pasture`/`graze_paddock` themselves
  (`src/farmbench/tools/registry/housing.ts:426`). `check_rotation` and
  `graze_paddock` therefore return `UNKNOWN_ID` for any id an agent can supply.
  Their advertised schemas also omit `paddockId`, `days` and `tMinC`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24-145`; verified in the
  probe's `SCHEMA` output), even though the dispatcher accepts those keys. Until
  paddocks are seedable or creatable, the rotational-grazing gate is a dead branch
  for this persona; field-level `manage_pasture` remains the only live pasture
  path.
- **F16 (S3, still-open):** `forageCoverDays`/`forageAlerts`
  (`src/farmbench/engine/forage.ts:657,669`) are advisory; the winter ration
  consumes hay directly, so a low hay budget only produces an alert.
- **F16 (S3, still-open):** predator id/control ids are duplicated between
  `src/farmbench/engine/predation.ts:24,63` and
  `src/farmbench/engine/state/invariants-livestock.ts:169-183`; a control's
  `permit` field is written at install (`predation.ts:282`) but never read by the
  risk math (only `conditionPct` is consumed at `:203`). `checkBarnHygiene`
  writes `lastHygieneDay` (`:352`) with no decay consequence in the risk path.

## Exact fixes

1. Add a `manage_pasture action:'create_paddock'` (or seed one in the opening
   scenario) that appends a `HousingPaddockState` to `state.paddocks`, and add
   `paddockId`, `toPaddockId`, `days`, `tMinC` to `COMMON_TOOL_ARG_KEYS` so the
   grazing tools are expressible from the advertised schema.
2. Make the forage budget constrain winter hay consumption (or relabel it
   "forecast only") in `src/farmbench/engine/forage.ts` and
   `src/farmbench/tools/registry-work-order-forage.ts`.
3. Import the predator id/control id constants from `predation.ts` into
   `invariants-livestock.ts`, and either consume `permit`/`lastHygieneDay` in
   `predationRisk` or remove them from the seam.
