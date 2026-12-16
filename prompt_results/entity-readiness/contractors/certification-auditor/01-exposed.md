# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Six certification programs | `organic`, `organic_transitional`, `welfare_certified`, `grass_fed`, `local_csa`, `pollinator_friendly` (`src/farmbench/catalog/data/certifications/certifications.json`) | source-verified |
| No hire_inspector tool | a repository search found no `hire_inspector` tool | source-verified (absence) |
| Audits are seeded engine events | certification audit path in `src/farmbench/engine/certifications.ts` and Night passes | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: `organic`, `organic_transitional`, `welfare_certified`, `grass_fed`, `local_csa`, `pollinator_friendly` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
