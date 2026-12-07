# Gate 1 — Triggerable and reachable

Verdict: **Pass for forage operations; partial for implement-specific failure.**

| Path | Public action | Handler / caller | Evidence |
|---|---|---|---|
| Mow | `manage_forage` `mow_forage` work order | `applyForageWorkOrderCompletion` (`src/farmbench/engine/forage.ts:1234`) | source-verified |
| Rake | `manage_forage` `rake_forage` | `:1253` | source-verified |
| Bale | `manage_forage` `bale_forage` | `:1282` → `baleForage` | source-verified |
| Cut window | forecast gate | `forageCutWindow` (`:1208`) | source-verified |
| Wet-bale combustion | Night | `advanceForageNight` (`:680`), `applyStorageCombustionNight` (`engine/infrastructure-assets.ts:2793` called `:3289`) | source-verified |
| Test | `manage_forage` test | `testForageLot` (`:1329`) | source-verified |
| Storage capacity | `manage_forage` bale destination | `FORAGE_STORAGE_CAPACITY_KG` (exported `forage.ts:146`) | source-verified |

Roller/mulcher are catalog implements (`equipment.json:555`, `:582`); their specific misuse consequences were not traced end-to-end in this audit (not re-probed). Dust-cleanup recovery is dead (see Gate 7).
