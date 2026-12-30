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
