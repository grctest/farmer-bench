# Step 1 — Inventory of exports and `@lat:` backlink coverage

This step inventories exported symbols under `src/farmbench/` and checks which carry a source-side `// @lat:` backlink, with special attention to the architectural anchors named in spec sections 3–4.

## Commands and raw counts

```sh
cd /workspace/farmer-bench
find src/farmbench -name '*.ts' | wc -l
grep -rEl '@lat:' src/farmbench --include='*.ts' | wc -l
grep -rEh '@lat:' src/farmbench --include='*.ts' | wc -l
```

| Measure | Value |
|---|---|
| `.ts` files under `src/farmbench/` | 574 |
| Files with ≥1 `@lat:` comment | 538 |
| Files with **zero** `@lat:` comments | 36 |
| Total `@lat:` comment lines | 654 |
| `export function` declarations | 3,283 |
| `export const` declarations | 1,411 |
| `export type` / `export interface` declarations | 1,720 |
| `export class` declarations | 16 |

Interpretation: an exhaustive one-backlink-per-export rule is not the operative contract (6,430+ exports vs 654 backlinks). The meaningful contract, stated in the spec's preamble, is that **architecturally significant symbols and every symbol the prose names** are described by a focused section and linked to the narrowest source location. The rest of this audit applies that contract.

## Section-4 and navigation anchors: existence and backlink status

Every anchor named in the spec and in `lat.md/navigation.md` exists in source. The table records whether a backlink is attached to the anchor's own declaration (not merely to a neighbouring export in the same file).

| Anchor | Defined at | Own `@lat:` backlink? | Notes |
|---|---|---|---|
| `createRun` | `src/farmbench/engine/facade.ts:90` | Yes (`:86-88`) | Attached to documented declaration |
| `endPhase` | `src/farmbench/engine/facade.ts:232` | Yes (`:221`) | Preceded by its doc block |
| `snapshot` | `src/farmbench/engine/facade.ts:312` | **No** | `@lat:` at `:291` belongs to `navSnapshot` (`:299`) |
| `runTick` | `src/farmbench/engine/tick.ts:72` | Yes (`:63-65`) | — |
| `TOOL_REGISTRY` | `src/farmbench/tools/registry.ts:361` | Yes (`:358-359`) | — |
| `invokeTool` | `src/farmbench/runner/dispatcher.ts:803` | Yes (`:800-801`) | — |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts:641` | Yes (`:630-633`) | — |
| `orchestrateSeason` | `src/farmbench/season/orchestration.ts:177` | **No** | `@lat:` at `:36-37` belongs to `AttemptManifest` (`:39`) |
| `RNG_STREAMS` | `src/farmbench/core/rng.ts:7` | Yes (`:4-5`) | — |
| `canonicalHash` | `src/farmbench/core/canonical.ts:37` | Yes (`:29-31`) | — |
| `loadCatalogBundle` | `src/farmbench/catalog/loader.ts:167` | **No** | `@lat:` at `:114-115` belongs to `LoadCatalogOptions` (`:118`) |
| `resolveRunConfig` | `src/farmbench/engine/run-config.ts:200` | Yes (`:194-195`) | — |
| `openRunStore` | `src/farmbench/persistence/run-store.ts:261` | Yes (`:259-260`) | — |
| `runProviderDay` | `src/farmbench/providers/session.ts:313` | **No** | `@lat:` at `:283-284` belongs to `dayEvidenceFields` (`:286`) |
| `createLogger` | `src/farmbench/logging.ts:35` | Yes (`:33`) | — |
| `loadSettings` | `src/farmbench/settings.ts:84` | Yes (`:74`) | — |

Four of the sixteen anchors are prose-linked but have no backlink of their own. See finding F-03.

## Zero-backlink modules that prose links into

All 36 zero-`@lat:` source files were cross-referenced against every `[[src/farmbench/...]]` link in non-test `lat.md` docs. **24 of them are linked from prose**, including ~89 distinct symbol fragments. Top offenders:

| Source module (zero `@lat:`) | Prose links | Distinct symbols linked |
|---|---:|---:|
| `src/farmbench/engine/calibrated-livestock.ts` | 16 | 16 |
| `src/farmbench/engine/calibrated-finance.ts` | 14 | 13 |
| `src/farmbench/engine/calibrated-weather.ts` | 12 | 12 |
| `src/farmbench/engine/power-system.ts` | 6 | 5 |
| `src/farmbench/engine/owner-lifecycle.ts` | 5 | 4 |
| `src/farmbench/engine/parcel-transfers.ts` | 5 | 5 |
| `src/farmbench/engine/infrastructure-assets.ts` | 5 | 5 |
| `src/farmbench/engine/animal-enterprises.ts` | 5 | 5 |
| `src/farmbench/engine/variable-irrigation.ts` | 3 | 2 |
| `src/farmbench/engine/crop-plan.ts` | 2 | 2 |

Full list (24, exactly as reported by the cross-reference script):

- `src/farmbench/engine/`: `calibrated-livestock.ts`, `calibrated-finance.ts`, `calibrated-weather.ts`, `power-system.ts`, `owner-lifecycle.ts`, `parcel-transfers.ts`, `infrastructure-assets.ts`, `animal-enterprises.ts`, `variable-irrigation.ts`, `crop-plan.ts`, `lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `bin-entry.ts`, `succession.ts`, `compliance-constants.ts`, `observe-alerts.ts`, `disaster-aid.ts`, `sensor-irrigation.ts`, `automation-effects.ts` (20).
- `src/farmbench/runner/`: `lifecycle-drivers-environmental.ts` (1).
- `src/farmbench/tools/registry/`: `info-common.ts`, `infrastructure.ts`, `disaster-aid.ts` (3).

`src/farmbench/engine/weather-compound-disasters.ts` also has zero backlinks, but the docs currently point at `engine/weather.ts` for those symbols instead (see finding F-01); it is not in the 24.

Verification of one-way linking:

```text
lat_refs("src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND")
→ No references found.
```

`lat.md/land-water.md:11` does link that exact symbol, but `lat refs` cannot discover the reverse direction because `calibrated-finance.ts` has no `@lat:` comment. See finding F-02.

## Symbols named in prose with neither a link nor a backlink

21 exported symbols appear as bare code spans in non-test `lat.md` prose, are real exports in a matching source file, and have no `#symbol` wiki link anywhere in the docs and no nearby `@lat:` comment. Full list with locations is in [step-2-section-coverage.md](step-2-section-coverage.md) and finding F-04.
