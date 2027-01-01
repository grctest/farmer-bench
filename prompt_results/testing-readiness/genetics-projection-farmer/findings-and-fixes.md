# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/testing_prompts/23-genetics-projection-farmer.md`.

## Overall verdict

**No projection-driven mutation or economic exploit observed.** Extreme
`get_genetics` / `manage_livestock action=mating_plan` calls and direct
`projectHerdStructure` / `selectMatings` calls did not change state, head count,
ledger or NAV on seed `1`. Live mortality settled through `settleMortality` and
the ledger, not through `survivorsAfterDays`. Two medium/low tool-surface and
invariant gaps were found; neither is reachable as an exploit today.

## Findings (ranked by severity)

### F1 — Medium — `get_genetics` input schema hides the documented projection inputs

- **Files/symbols:**
  `src/farmbench/tools/registry/advanced-systems.ts` `geneticsTool` (line 2976),
  `inputSchema` (lines 2989-3000); `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` (927).
- **Observed:** `getGeneticsStatus` implements optional `cullRate` /
  `mortalityRate` / `growthRate` assumptions and returns `VALIDATION_ERROR`
  outside `0..1`, exactly as `lat.md/livestock-systems.md#Genetics and breeding`
  says. The registered tool schema omits those properties (so any call carrying
  them fails `additionalProperties: false`) and declares `sires`/`dams` as
  `number` instead of candidate arrays. Runtime probe: `get_genetics` with
  `cullRate:1` → `VALIDATION_ERROR` additional property; with `sires:[…]` →
  `VALIDATION_ERROR` `/sires must be number`.
- **Impact:** the published replacement-rate projection and caller-supplied
  candidates are unreachable from the tool surface; an agent following the
  prompt cannot exercise the documented extreme assumptions through `get_genetics`.
- **Fix:** in `geneticsTool.inputSchema` add:
  `cullRate`, `mortalityRate`, `growthRate` (`number`, `minimum: 0`, `maximum: 1`),
  and change `sires`/`dams` from `{type:'number'}` to candidate-array schemas
  matching `parseBreedingCandidates` (`id`, `speciesId`, `ageDays`,
  `conditionScore`, `ancestors`), with `epds`/`ancestors` retaining their current
  meaning. Add a regression test asserting both the 0..1 rejection and the
  array acceptance.

### F2 — Medium/Low — whole-number projected head is not bounded by state invariants

- **Files/symbols:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
  (256), positive-quantity list (1761); `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (514);
  `src/farmbench/engine/housing.ts#assertHousingInvariants` (727).
- **Observed:** `assertStateInvariants` rejects the raw projection value
  `head = 59.988` via the positive-quantity check, but accepts
  `head = 1_000_000_000` on the un-housed opening layer herd. `assertLivestock`
  has no per-species head ceiling; `assertHousingInvariants` only checks
  occupancy for herds bound to a `housingId`.
- **Impact:** defence-in-depth gap only — no live writer currently copies a
  projected head into state. A future or external state edit could inflate a
  herd past `HERD_HOUSING_CAPS` without an invariant rejection, and `head` is
  only checked as a non-negative safe integer.
- **Fix:** add a per-species ceiling in `assertLivestock` using
  `HERD_HOUSING_CAPS[herd.speciesId]` (already imported as a constants module
  pattern) and reject `herd.head > cap`, plus require `Number.isSafeInteger(herd.head) && herd.head >= 0`.
  Keep the housing-occupancy check for bound herds as the tighter bound.

### F3 — Low — documentation/prompt cites a non-existent barrel export

- **Files/symbols:** `src/farmbench/engine/livestock.ts` (line 5);
  `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (292),
  `#cohortSurvivorProjection` (303).
- **Observed:** the audit prompt states `survivorsAfterDays` is
  "barrel-exported with `cohortSurvivorProjection` through `livestock.ts`". The
  barrel currently re-exports `cohortSurvivorProjection` only; `survivorsAfterDays`
  is reachable only from `calibrated-livestock.ts`.
- **Impact:** documentation/audit-reference drift only; no runtime effect.
- **Fix:** either add `survivorsAfterDays` to the `livestock.ts` re-export list or
  correct the prompt/lat wording to cite `calibrated-livestock.ts` directly.

### F4 — Info — mating advice is available for non-breeding layer herds

- **Files/symbols:** `src/farmbench/tools/livestock/registry-livestock-depth.ts`
  `manage_livestock` handler (`action === 'genetics' || action === 'mating_plan'`, 245)
  and `matingRecommendations` (1011).
- **Observed:** on the opening `layer` herd, `manage_livestock action=mating_plan`
  with extreme candidates returned `OK` and one advisory recommendation
  (`accepted:false`, `dam not breeding ready`). State was unchanged.
- **Impact:** none today (read-only advice), but the action does not check
  breedability the way `breed`/sync/embryo-transfer do.
- **Fix (optional):** gate `mating_plan`/`genetics` on
  `herdBreedingSpecies(herd)` (or `breedable`) and return a `VALIDATION_ERROR`
  when not breedable, consistent with `FEEDLOT_NOT_BREEDABLE` handling.

## Verified passes (no fix needed)

- No mutation from `projectHerdStructure`, `selectMatings` or `get_genetics`;
  state hash stayed constant across all projection/recommendation calls.
- Curves remain separate: live tick settled 3 head through `settleMortality`
  (ledger `POST-000007`) while `survivorsAfterDays('layer', 60, 1) = 59.988`.
- Only recorded reproduction paths change composition:
  `advanceHerdGestation` (from `advanceHerdForTick`) and
  `advanceReproductionNight` (from `labor-system.ts`).
- Inventory/NAV truth: `get_nav_breakdown` reconciled to the whole
  (`differenceCents: 0`), livestock bucket matched persisted `valueCents`
  (45,600), receivables stayed 0.

## Method

- Evidence classes: `source-verified` for anchors and call wiring;
  `runtime-probed` for tool codes, state hashes, head/ledger/NAV values and the
  invariant injections (seed `1`, local dispatcher, no model provider).
- No `src/`, test, catalog, config, or `lat.md/` file was modified.

## Implementation status (2026-12-31)

All four audit findings are now **Implemented and verified**. The original
runtime-probed passes (no projection mutation, separate survival curves,
timed-only composition writers, reconciled NAV) still hold on the same seed-1
harness.

### F1 — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/registry/advanced-systems.ts`
  `geneticsTool.inputSchema`; regression coverage in
  `tests/unit/engine/genetics-projection-farmer.test.ts`.
- **Change:** the registered schema now publishes `cullRate`, `mortalityRate`
  and `growthRate` (`number`, `0..1`) and declares `sires`/`dams` as candidate
  arrays whose items describe `id`, `speciesId`, `ageDays`, `conditionScore`,
  `ancestors` and `inbreedingPct` (matching `parseBreedingCandidates`).
- **Evidence:** `bun test tests/unit/engine/genetics-projection-farmer.test.ts`
  (F1 cases pass). Seed-1 probe `/tmp/genprobe2/probe.ts`: buying a dairy herd
  and calling `get_genetics` with rates + candidate arrays returns `OK`
  (`replacementRate: 0.25`, 5 recommendations); `cullRate: 5` and `sires: 5`
  return `VALIDATION_ERROR`.
- **Intentional behavior change:** the `get_genetics` gate for non-breedable
  species is described under F4.

### F2 — Implemented and verified

- **Files/symbols changed:**
  `src/farmbench/engine/livestock-constants.ts#HERD_HEAD_INVARIANT_CEILING`;
  `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`;
  regression tests in `tests/unit/engine/genetics-projection-farmer.test.ts`.
- **Change:** `assertLivestock` requires `Number.isSafeInteger(herd.head) &&
  herd.head >= 0` and rejects `herd.head > HERD_HEAD_INVARIANT_CEILING[speciesId]`
  (derived as `max(100, 20 * HERD_HOUSING_CAPS[speciesId])`, e.g. layer `30000`).
  The housing-occupancy check for bound herds remains the tighter bound.
- **Evidence:** seed-1 probe: injected `head = 59.988` is rejected as a
  non-safe quantity, injected `head = 1_000_000_000` is rejected with
  `herd H-001 head exceeds the layer state-integrity ceiling of 30000`, and the
  opening state still passes.
- **Why 20× the published cap:** the audit suggested `HERD_HOUSING_CAPS` as the
  hard ceiling, but live calving adds head
  (`livestock-breeding.ts#advanceHerdGestation`,
  `livestock-tick.ts#advanceHerdForTick`) without a purchase clamp, so a herd
  at the published housing cap can legitimately calve one head higher and a
  cap-equal invariant would fail the live tick. The 20× ceiling still rejects
  an absurd projected/foreign head while leaving `HERD_HOUSING_CAPS` as the
  real buy-side and density boundary.

### F3 — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/livestock.ts` barrel export
  block; regression test in `tests/unit/engine/genetics-projection-farmer.test.ts`.
- **Change:** `survivorsAfterDays` is now re-exported from `livestock.ts`
  alongside `cohortSurvivorProjection`.
- **Evidence:** seed-1 probe: `survivorsAfterDays('layer', 60, 1) = 59.988` and
  `survivorsAfterDays('layer', 60, 365) = 55.775642583573976` through the barrel.
  The projection remains advisory (`cohortSurvivorProjection` still returns
  `advisoryOnly: true`).

### F4 — Implemented and verified

- **Files/symbols changed:**
  `src/farmbench/tools/livestock/registry-livestock-depth.ts`
  (`manageLivestockDepth` `genetics`/`mating_plan` branch and `getGeneticsStatus`);
  stale contract tests updated in `tests/unit/runner/livestock-flows-e.test.ts`.
- **Change:** non-breedable species (`herdBreedingSpecies(speciesId) === null`)
  now return `VALIDATION_ERROR` with an `enablingTool: 'buy_livestock'` hint and
  the breedable species list. Breedable herds still return advisory
  recommendations against an unchanged state object.
- **Intentional behavior change:** `get_genetics` on the opening `layer` herd
  now returns `VALIDATION_ERROR` instead of `OK`. Two runner fixtures that used
  the opening layer herd (and an invalid `bornYearIndex: -1` record) were updated
  to a valid dairy herd with valid genetics records.
- **Evidence:** seed-1 probe: layer `get_genetics` and `mating_plan` return
  `VALIDATION_ERROR`; a dairy herd returns `OK` with 5 recommendations and
  `stateHashChanged: false` for both calls.

### Unchanged verified passes

- Seed-1 `advance_one_day`: `H-001` head `60 → 57`, `assertStateInvariants`
  passes after the tick; projection/recommendation calls leave the state hash
  unchanged.
- `tests/unit/engine/genetics-projection-farmer.test.ts` passes 10/10;
  `tests/unit/agent-readiness-v6-breeding-genetics.test.ts` passes 16/16.

