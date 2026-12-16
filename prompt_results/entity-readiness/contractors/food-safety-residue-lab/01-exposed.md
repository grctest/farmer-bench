# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Lab tool registered | `foodSafetyResidueLabToolEntries` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:361`) | source-verified |
| Traceability gate shared | `lotConsumptionBlock`/shared outlet gates (`src/farmbench/engine/food-safety.ts`; `lat.md/community-welfare.md`) | source-verified |
| Withdrawal windows are engine state | antibiotic withdrawal in the livestock/food-safety path (`src/farmbench/engine/livestock-health.ts`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: `foodSafetyResidueLabToolEntries` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
