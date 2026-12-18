# Stage 2 — Registration

**Stage verdict: fully functional, source-verified.** Free enrollment, species gating, repeat refusal, and implicit enablement all hold in current source.

## Complete trace

| Gate | Current truth | Evidence class | Exact symbol |
|---|---|---|---|
| Public tool / exact schema | `register_species_detail`, domain `livestock`, phase `M/A/E`, order 94.6. Handler reads `herdId` with alias `herd_id` (`stringArgAny`). Provider schema is generated from the fallback table and includes `herdId`/`herd_id`. | source-verified | `tools/registry/species-husbandry.ts:21-39`; `tools/input-schema-fallbacks.json#register_species_detail` |
| Registration/availability predicate | No `prerequisite` domain and not in `LIVESTOCK_ONLY_TOOLS`; phase `M/A/E` only. Unknown herd returns `UNKNOWN_HERD`, incompatible species `WRONG_SPECIES`, existing seam `PRECONDITION_FAILED`. | source-verified | `tools/registry.ts#availableToolsForState:1054-1088`; `engine/species-husbandry.ts#registerSpeciesDetail:804-823` |
| Handler | Resolves herd by id, checks `detailKindFor(speciesId)`, refuses a second registration, and writes `speciesDetail: { kind }` with zero cash/ledger effect. | source-verified | `engine/species-husbandry.ts:810-822` |
| Engine mutation | Pure state patch on `state.livestock[index].speciesDetail`; no ledger, inventory, labor or clock mutation. | source-verified | `engine/species-husbandry.ts:820-822` |
| Scheduler/Night caller | None. `advanceSpeciesChoresNight` only reads `speciesDetail` when present (stage 5). | source-verified | `engine/species-husbandry.ts#advanceSpeciesChoresNight:945-1026` |
| Persisted state / invariants | `SpeciesDetailState` optional seam; no additional invariant is added at registration. Invariants that later read it: guardian-walk-on-empty-herd check (`invariants-livestock.ts:441-453`) and product-bucket bounds (`181-199`). | source-verified | `engine/state/invariants-livestock.ts` |
| Observation / alert | Before registration, `get_species_status` omits the herd; `speciesChoreAlerts` still emits due rows with `unregistered` message suffix and `enablingTool: 'register_species_detail'` (`species-husbandry.ts:700,752-757`). | source-verified | `engine/species-husbandry.ts:697-758` |
| Ledger / NAV settlement | Free; no posting. NAV touch is indirect via later health/egg effects. | source-verified | `engine/species-husbandry.ts:804-823` |

## Species gate — source-verified

`detailKindFor`: `layer`/`broiler` → `poultry`; `sheep`/`doe`/`goat` → `small_ruminant`; `guardian_dog`/`dog` → `working_dog`; otherwise `null` → `WRONG_SPECIES`. This matches `lat.md/livestock-systems.md#Species-specific husbandry` and `lat.md/livestock.md#Detail levels`.

## Repeated registration and implicit enablement

- **Repeat:** `herd.speciesDetail !== undefined` → `PRECONDITION_FAILED` (`species-husbandry.ts:817-818`); tool forwards the code unchanged (`tools/registry/species-husbandry.ts:33-37`). Non-destructive.
- **Implicit enablement:** `performSpeciesChore` uses `const detail = herd.speciesDetail ?? { kind }` and writes a full `speciesDetail` patch on success (`species-husbandry.ts:293,539-546`), so a chore is claimable without a prior `register_species_detail` call. The tool description advertises this (`tools/registry/species-husbandry.ts:30`). Note the two routes are not both idempotent-safe against each other: after a chore implicitly creates the seam, a subsequent explicit registration returns `PRECONDITION_FAILED` — expected, but an agent must not assume registration is still available.

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Free, species-gated enrollment | source-verified | `registerSpeciesDetail:814-819` |
| `PRECONDITION_FAILED` on repeat | source-verified | `registerSpeciesDetail:817-818` |
| Chore implicitly enables seam | source-verified | `performSpeciesChore:293,539-546` |
| Guardian dog acquired then registered | source-verified (static) + not probed | stage 1 buy path + this handler; no runtime run |
