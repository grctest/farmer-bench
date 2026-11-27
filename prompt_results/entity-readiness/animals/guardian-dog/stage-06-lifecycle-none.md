# Stage 6 — Lifecycle: none by design

**Verdict: Fully functional (intentional absence enforced).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| No `SPECIES_GROWTH_CURVES.guardian_dog` | `src/farmbench/engine/livestock-growth.ts:48-135` (absence) | source-verified |
| No `BREEDING_WINDOWS.guardian_dog`; `herdBreedingSpecies` returns null for dog | `livestock-breeding.ts:36-41`, `:339-355` | source-verified |
| No reproduction work order generated for dog | `registry-livestock-sales.ts:1786-1809` (`breedingSpecies===null` → no parturition item) | source-verified |
| No ration entry, no product | `livestock-ration.ts:57-94`; `animals.json:139` | source-verified |

## Full trace

- **Public tool / exact schema.** No growth-stage, breeding, gestation, litter or weaning action accepts `guardian_dog`; such an attempt resolves to a validation error or a no-op because the species has no curve/window/breeding tag.
- **Handler / engine mutation.** `weightAtAgeKg('guardian_dog', …)` returns 0; `breedingSpeciesForHerd('guardian_dog')` returns null; no scheduled parturition row is created.
- **Night caller.** No reproduction Night path for the species.
- **State + invariants.** No gestation/litter fields created for dog herds.
- **Observation / alert.** Herd status shows a working animal with no production stages.
- **Ledger / NAV.** No calf/litter inventory minted.
- **Exact source symbols.** `SPECIES_GROWTH_CURVES` `livestock-growth.ts:48`; `herdBreedingSpecies` `livestock-breeding.ts:340`; `breedingSpeciesForHerd` `registry-livestock-sales.ts:1342`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Absence is intentional and enforced by data tables, not an untested gap. Pass.
