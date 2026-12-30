# Stage 2 — Registration

**Verdict: Functional (source-verified; not runtime-probed).**

## Gate-by-gate trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation | Observation / rejection | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `register_species_detail` (`M/A/E`) | `registry/species-husbandry.ts:24-41`; args `herdId`/`herd_id` (common keys) and `action`; provider surface via `fallbackArgKeysFor` + `handlerArgSurfaceFor(..., strict)` (`registry.ts:393-421`); single registry entry, no alias/placeholder | inline handler | `registerSpeciesDetail` (`species-husbandry.ts:813-838`) | `OK { herdId }` | source-verified |
| Reachable | any herd already in `state.livestock` | no prerequisite/domain gate; `state.clock.phase` gated by dispatcher `isToolAvailableInPhase` (`runner/dispatcher.ts:1218-1232`) | n/a | n/a | phase error is `PHASE_NOT_ALLOWED` | source-verified |
| Species gate | poultry / small_ruminant / working_dog | `detailKindFor` (`species-husbandry.ts:270-278`) | `registerSpeciesDetail` | `{ kind }` only | `WRONG_SPECIES` | source-verified |
| Free | no ledger, no cash check | `registerSpeciesDetail` never posts | `registerSpeciesDetail` | no cash movement | returns `OK { herdId }` | source-verified |
| Duplicate | second call | `speciesDetail !== undefined` guard (`species-husbandry.ts:826-828`) | `registerSpeciesDetail` | no change | `PRECONDITION_FAILED` | source-verified |
| Implicit seam | `perform_species_chore` on an unregistered herd | `const detail = herd.speciesDetail ?? { kind }` (`species-husbandry.ts:299`) | `performSpeciesChore` | writes a full `speciesDetail` with `kind` plus the chore stamp (`:552-566`) | `OK`; alert text already names `register_species_detail` while unregistered (`:763`) | source-verified |
| Idempotence | repeat registration | guard above | n/a | no state change on the failure branch | `{ state, code: 'PRECONDITION_FAILED' }` returned with the original state | source-verified |

## Checks

- **Exactly one registry entry and no shadow registration.** `speciesHusbandryToolEntries` is spread once into `TOOL_REGISTRY` (`tools/registry.ts:186`); there is no entry in `ALIAS_TOOL_BY_NAME` (`registry.ts:986-993`) and no second `register_species_detail` definition anywhere in `src/farmbench/tools` (grep). **Source-verified.**
- **Schema admits the handler's arguments and aliases.** `stringArgAny(asRecord(args), 'herdId', 'herd_id')` (`registry/species-husbandry.ts:31`). `input-schema-fallbacks.json` publishes both spellings for `register_species_detail`, and `mutationToolArgKeys` keeps handler-recorded keys (`registry.ts:393-421`), so the closed schema admits both. **Source-verified.**
- **Free enrollment.** `registerSpeciesDetail` returns `{ ...state, livestock }` with no ledger entry and no cash check. **Source-verified.**
- **`PRECONDITION_FAILED` on repeat.** Guard at `species-husbandry.ts:826-828`. **Source-verified.**
- **Chore implies registration.** `performSpeciesChore` builds `detail = herd.speciesDetail ?? { kind }` and persists the merged detail block on success (`species-husbandry.ts:299`, `:552-566`). **Source-verified.**
- **Registration does not create the poultry batch.** `registerSpeciesDetail` only writes `{ kind }`; it does not call `registerPoultryCycle`. This is the second half of SC-09: the agent gets a species-detail seam but `collect_eggs` still refuses with `no active laying batch`.
- **No invariant or duplicate-id risk.** `assertCropAnimalCareState` (`state/invariants-extra.ts:684-702`) validates `detail.kind`, `litterConditionPct` 0..100, integer `eggsCollectedDozens`, `brooderTempC` 0..50, `lastChoreId` membership and `lastEggCollectDay` 1..365; it is registered as the `'crop animal care'` invariant domain (`state/invariants.ts:151`). **Source-verified.**

## Stage verdict

Registration is the cleanest stage of the loop: one exposed, free, species-gated, repeat-refusing tool that persists an optional seam and implicitly enables it on the first chore. It is not blocked by any defect. Its only gap is not seeding the poultry batch that the egg chore requires (SC-09).
