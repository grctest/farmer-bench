# Stage 6 - Live path versus advisory

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `buildCompostPile`, `turnCompost` and `applyFinishedCompost` move finished mass into `soil-amendments.ts#applySoilAmendment`, and is every named helper actually called?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Pile | `buildCompostPile` is called by `manage_manure action=pile` (`src/farmbench/tools/registry/manure-storage.ts:221-226`). |
| Turn | `turnCompost` by `action=turn` (`:246`). |
| Apply | `applyFinishedCompost` by `action=apply` (`:261-267`). |
| Soil return | `applyFinishedCompost` calls `applySoilAmendment` (`manure-storage.ts:1005`), then `applyNutrients` for the scaled profile nutrients (`:1126-1138`). |
| Cure | Night transition inside `advanceManureStorageNight` (`:625-676`), live from `finance-system.ts:198`. |
| Prompt claim | The prompt says helpers may be "documented but uncalled"; the named ones are called, and the earlier "no production callers" premise for `manureStorageSafe`/`manureReconciliation` is contradicted by current source. |
| Exact symbols | `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `applySoilAmendment`. |

## Trace

1. Each public action routes to its engine function.
2. The engine's finished mass reaches the shared amendment authority.
3. The cure transition runs in the canonical Night.

## What holds

- No named helper is document-only.
- The land-return path is the shared amendment path, not a parallel one.

## Gaps

- The provider schema for the actions (MNP-CMP-01).
