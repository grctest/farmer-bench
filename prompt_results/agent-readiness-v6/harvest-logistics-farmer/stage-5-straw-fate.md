# Stage 5 - Straw fate

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `manage_harvest action=straw` (`src/farmbench/tools/registry/harvest-logistics.ts:101-108`) |
| Handler | `setStrawFate` (`src/farmbench/engine/harvest-logistics.ts:207-224`) |
| Validation | field must exist (`UNKNOWN_FIELD`, `:213`); fate is `'bale' | 'chop' | 'graze'` from the schema/handler |
| Mutation | sets `field.strawFate` (`src/farmbench/engine/state/field-state.ts:55`) |
| Persisted state | `FieldState.strawFate` |
| Display readers | `observe-views.ts:2854`, `registry/harvest-logistics.ts:118-123` |
| Residue/nutrient readers | **none** - grep `strawFate` over `src/farmbench` finds only the write, the type, the display and the readout |
| Bale/grazing work orders | **none** - no bale or graze work-order reads `strawFate` |
| Erosion | `runoffForField`/erosion helpers read residue kg/ha and cover, not `strawFate` |

## Consequence

`bale` does not reduce residue or export nutrients, `chop` does not return
residue, and `graze` does not create grazing work or residue removal. Harvest
residue is written independently by `residueKgHaForHarvest` at completion
(`src/farmbench/engine/crop-completion.ts`, called in the harvest path), so the
straw choice is purely cosmetic today.

## Stage verdict

**Not functional as a residue/nutrient accounting mechanic.** The action is
reachable and persisted, but nothing consumes it - the prior V33-03 finding is
re-derived as still open.
