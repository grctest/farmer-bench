# Stage 6 — Predation and pasture: guardian controls, rotation, stocking, hay

## Intended behavior (design docs)

An optional per-herd predation seam adds seeded risk, priced controls (including
guardian dogs), a disposal choice and barn-hygiene rounds
(`lat.md/livestock-systems.md#Predation and barn hygiene`). Paddock rest and residual
limits bound grazing (`PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`,
`lat.md/livestock-systems.md#Housing and grazing`); stocking density prices condition
and mortality (`lat.md/community-welfare.md#Housing and pasture`). A forage seam
tracks a hay budget and home-grown feed (`lat.md/crops.md#Forage enterprise`). All
owner-only nightly domain passes, including predation and herd work, now run through
a shared helper (`lat.md/machinery-labor.md#Labor`).

## What works now

- `manage_predation` (`src/farmbench/tools/registry/predation.ts:20-127`) is a real,
  priced surface: `register` creates the seam, `install` appends a control and posts
  cash (lethal `trap` requires `permit:true`), `dispose` sets the method, `hygiene`
  pays and records care tasks with a seeded pest count, `status` reads back.
- Night settlement is real: `advancePredationNight` computes seasonal risk with
  decaying control efficacy and posts bounded kill/injury events with death
  movements, and hygiene feeds disease through `predationIntroductionMultiplier`
  (`src/farmbench/engine/predation.ts:192-249,362-488`). It is called on owner-only
  farms via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (Wave A fix,
  `lat.md/machinery-labor.md#Labor`). Alerts feed `buildObservation`
  (`predation.ts:490-535`).
- `manage_pasture` and `lease_pasture` mutate real state (stage 2); `manage_forage`
  work orders, hay/silage lots and a head-day budget are genuine
  (`src/farmbench/engine/forage.ts#setForageBudget:531`, `lat.md/crops.md#Forage enterprise`),
  and home-grown hay is consumed by the winter ration.

**Fixed-seed probe (seed 1), 20 sheep:** `manage_predation register` → `OK`;
`install {controlId:'guardian_dog'}` → `OK PRED-CTRL-H-002-0` (a 60,000¢ control);
`install {controlId:'trap', permit:false}` → `PERMIT_REQUIRED` (gate works);
`hygiene` → `OK`; `status` reports the installed control with `conditionPct:100`.
No kill events fired on seed 1 with the dog control installed.

## What is broken or missing now

1. **The documented grazing gates are unreachable (F8, S2).** `checkRotation` and
   `grazePaddock` (`src/farmbench/engine/grazing.ts:335,209`, with
   `PADDOCK_REST_DAYS_REQUIRED = 21` at `grazing.ts:79` and `RESIDUAL_MIN_CM = 8` at
   `grazing.ts:81`) have **no tool caller anywhere in `src/`**, and no
   `graze_paddock`/`check_rotation` tool is registered. `rotate_pasture`
   (`src/farmbench/tools/registry/housing.ts:362-369`) hand-rolls a graze leg with
   `restDays: 0` and `parasiteLoad += 0.05`, bypassing the 21-day rest gate, residual
   limit and parasite decay (`lat.md/livestock-systems.md#Housing and grazing`).
   A sheep farmer cannot perform the documented rotation loop through tools.
2. **Stocking-density condition penalty has an inverted sign (F9, S2).**
   `overstockingConditionPenalty` returns a non-negative number
   (`src/farmbench/engine/housing-grazing.ts:112`), but the nightly tick computes
   `healthPct: ... - overstock * 0.5 + grazingPenalty + rangeBonus - ...`
   (`src/farmbench/engine/livestock-tick.ts:780-796`, `grazingPenalty` defined at
   `livestock-tick.ts:507-508`), so **overstocking raises health**. Mortality is
   correctly increased (`livestock-tick.ts:681`), so the model contradicts itself.
   Both effects are gated on `pastureAcres > 0`, which only `manage_pasture assign`
   sets.
3. **Guardian dog as an animal is still unreachable (F7).** The control works, but
   there is no dog herd, walks or dog-specific husbandry; the two systems share a
   name and no state.
4. **Predation options are opaque from orientation.** `manage_predation status`
   returns controls and alerts but not efficacy, decay or next risk window, and
   `predationAlerts` name no enabling tool (`predation.ts:509-529`). An agent that
   pays 60,000¢ for a dog cannot tell whether it was useful.
5. **Forage budget is advisory only (F16, S3).** `forageCoverDays` and `forageAlerts`
   (`src/farmbench/engine/forage.ts:578-585,617-629`) only surface an alert; the
   winter ration consumes hay inventory directly and is not constrained by the
   budget.
6. **Duplicate constants / write-only fields (F16).** Predator ids/caps are
   duplicated between `src/farmbench/engine/predation.ts:63-101` and
   `src/farmbench/engine/state/invariants-livestock.ts:169-183`; control
   `permit`/`conditionPct` and `lastHygieneDay` are written but never read by the
   risk math.
7. **Undocumented control id (N2, S3).** `manage_predation install` requires the
   argument `controlId` (`predation.ts:47-48`); a probe using `control:'guardian_dog'`
   failed with `UNKNOWN_PRODUCT` before the correct key was used. The tool
   description does not list valid control ids or the permit rule for `trap`.

## Exact fixes

- Register `check_rotation` and `graze_paddock` tools wired to `checkRotation` /
  `grazePaddock`, add their keys to the fallback schema, and have `rotate_pasture`
  call them instead of its inline graze leg
  (`src/farmbench/engine/grazing.ts:209,335`, `tools/registry/housing.ts:362-369`).
- Change `+ grazingPenalty` to `- grazingPenalty` at
  `src/farmbench/engine/livestock-tick.ts:784` and move the hard-coded
  `sustainableAuHa = 2` (`livestock-tick.ts:507-508`) to a documented per-species
  parameter; add a test that higher stocking density never raises `healthPct`.
- Make the guardian-dog control require a real dog herd/chore, or rename it to a
  priced service so the two mechanics are not conflated (stage 3).
- Return control efficacy, expected risk reduction and decay in
  `manage_predation install/status`, add `enablingTool:'manage_predation'` to
  `predationAlerts`, and document the valid `controlId` values and permit rule.
- Make `forage budget` constrain winter-ration consumption or label it explicitly
  advisory; de-duplicate predator constants into the engine module and import them
  in `invariants-livestock.ts`; consume or remove write-only fields.
