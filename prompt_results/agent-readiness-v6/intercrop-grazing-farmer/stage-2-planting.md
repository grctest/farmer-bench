# Stage 2 — Planting

## Scope

`plant_intercrop` (`M/A/E`) with `fieldId`/`field_id` and closed `companionId`/`companion_id`
(`clover`, `vetch`, `cereal_rye`, `oats_nurse`, `cover_mix`). Verify one active companion per
field, engine-priced seed cost, initial forage, and rejection when a prior companion is still
active. Direct mutation, not a work order.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed (registry) | exactly one entry, order 151, name `plant_intercrop`, domain `field_work`, action `plant_intercrop`, phase `M/A/E`, no `placeholder`, no `available`/`prerequisite` | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Exposed (schema) | generated closed field_work validation schema accepts `fieldId`/`field_id`, `companionId`/`companion_id`; `action` optional; unknown keys rejected | `src/farmbench/tools/registry.ts#validationSchemaFor`, `#TOOL_REGISTRY`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` | source-verified |
| Reachable | no prerequisite, no capacity/inventory/certification gate; offered in every M/A/E state; cash gate inside handler | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed (dispatcher) | `validateToolArgs` normalizes aliases (`normalizeToolArgKeys`); handler is synchronous; dispatcher asserts invariants after mutation | `src/farmbench/runner/dispatcher.ts#invokeTool`, line ~1660 `assertStateInvariants(nextState)` | source-verified |
| Executed (handler) | unknown companion → `UNKNOWN_PRODUCT`; unknown field → `UNKNOWN_FIELD`; fish-pond field → `FIELD_UNAVAILABLE`; active companion → `PRECONDITION_FAILED`; cash short → `INSUFFICIENT_FUNDS` | `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#isIntercropId`, `#INTERCROP_PROFILES` | source-verified |
| Effective (one active companion) | `field.intercrop !== undefined && terminatedYearIndex === undefined` refuses; a terminated companion may be replanted (new object) | `src/farmbench/engine/intercropping.ts#plantIntercrop` | source-verified |
| Effective (engine seed cost) | `costCents = max(1, round(field.acres * profile.seedCostCentsPerAcre))`, debits `seed`/credits `cash` via balanced ledger posting; no caller price | `src/farmbench/engine/intercropping.ts#plantIntercrop`, `pay`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Effective (initial forage) | `forageKgHa = round(((field.forageKgHa ?? 0) + profile.forageKgHa) * 100) / 100`; value is **added** to existing field forage | `src/farmbench/engine/intercropping.ts#plantIntercrop` | source-verified |
| Effective (profiles) | clover 3200c/ac, 0.93, 55 kgN/ha, 2400 kg/ha; vetch 2600/0.95/70/2100; cereal_rye 1900/0.97/25/3000; oats_nurse 2200/0.90/20/1800; cover_mix 4600/0.60/43/6178 (COVER_MIX_FULL_BIOMASS_KG_HA) | `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`; `src/farmbench/engine/phenology.ts#COVER_MIX_FULL_BIOMASS_KG_HA` | source-verified |
| Scheduler/Night caller | none (direct mutation); Night agronomy advances `intercropFactor` quality for an active companion; no Night growth of companion forage | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/systems.ts#createStandardSystems` | source-verified |
| Persisted state/invariants | `FieldState.intercrop` (`companionId`, `plantedYearIndex`, `plantedDay`, `grazing[]`); `assertStateInvariants` → `assertCropAnimalCareState` validates `isIntercropId`, `plantedDay` 1..365, `grazing.length <= 8`, record day 1..365 and non-negative forage | `src/farmbench/engine/state/field-state.ts`; `src/farmbench/engine/state/invariants-extra.ts` lines ~600–616 | source-verified |
| Observation/alert | `intercrop:<fieldId>` alert appears after plant; `get_intercrop_status` lists the field; no alert names `plant_intercrop` | `src/farmbench/engine/intercropping.ts#intercropAlerts`; `src/farmbench/engine/observe-views.ts` | source-verified |
| Ledger/NAV | `seed` expense / `cash` credit balanced; no NAV asset created for standing companion forage | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified |
| Repeatable | after termination, replant is allowed; grazing record cap and `terminatedYearIndex` reset on replant | `src/farmbench/engine/intercropping.ts#plantIntercrop` | source-verified |

## End-to-end trace

1. `availableToolsForState(state, 'morning'|'afternoon'|'evening')` includes `plant_intercrop`
   because domain `field_work` has no prerequisite and no `available` predicate.
2. `exportToolSchemas` publishes the generated closed schema; dispatcher `validateToolArgs`
   rejects unknown keys and normalizes snake_case aliases.
3. `invokeTool` → handler reads `fieldId`/`field_id`, `companionId`/`companion_id`, rejects a
   non-profile companion (`UNKNOWN_PRODUCT`), then calls `plantIntercrop(state, fieldId,
   companionId, state.clock)`.
4. `plantIntercrop` validates the field, rejects a live companion (`PRECONDITION_FAILED`), charges
   `acres × seedCostCentsPerAcre` through `pay` (seed debit / cash credit, `postLedgerEntry`),
   writes `field.intercrop` and increases `field.forageKgHa`.
5. On the next tick, `createAgronomySystem` multiplies `physicalQuality` by
   `intercropFactor(field, clock)` (`age <= 60 ? competitionFactor : 1`), which reduces yield via
   `cumulativeQuality` for the early competition window.
6. Invariants pass because `companionId` is a profile, `plantedDay` is in 1..365 and the grazing
   array is empty.

## Counter-observations and defects

- **Forage add vs ceiling (F-60-12, Low)**: `plantIntercrop` adds profile forage to existing
  `field.forageKgHa`, but `coverPaddockFor` caps `forageCeilingKgHa` at `profile.forageKgHa` the
  first time and reuses `forageCeilingMaxKgHa` on replant. A field with pre-existing cover residue
  is silently clipped on the first graze, and a rye→clover replant keeps the rye ceiling (3000)
  against a clover profile (2400).
- **Cover-stand coexistence (F-60-06, High)**: nothing prevents planting a `cover_mix` companion on
  a field already holding a `cover_mix` `cropStand`. On `terminate_cover`, `applyCoverTermination`
  banks the catalogue cover-mix credit *and* the scale-2 handler then calls `terminateIntercrop`,
  banking the 43 kg/ha profile credit a second time (see stage 4/6).
- **Replant resets caps (F-60-08, Medium)**: the eight-graze cap lives inside
  `intercrop.grazing`, which `plantIntercrop` resets to `[]` even after a same-year termination, so
  the per-field grazing cap is per planting, not per crop year.

## Gate result

**Partially functional.** Exposed, reachable, executed and effective for planting cost and
competition; two state-coexistence and scaling defects remain.

