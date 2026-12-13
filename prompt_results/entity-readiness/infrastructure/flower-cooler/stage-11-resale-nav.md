# Stage 11 — Resale and NAV

**Result: Not functional.** The same physical cooler is priced twice, and its asset survives the structure sale. Both are Critical.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Build cash | one 400,000c `structures`/`cash` posting | `src/farmbench/engine/infrastructure-assets.ts:596-620` | source-verified |
| Structure NAV | `structureNavBasisCents` prices every structure at `fullResaleValueCents` = 500,000c | `src/farmbench/engine/scoring.ts:454-460`, `:824-830` | source-verified |
| Asset NAV | `infrastructureAssetNavValueCents` adds `registrationCost(flower_cooler) × condition − failed write-down` = 400,000c | `src/farmbench/engine/scoring-nav-helpers.ts:35-48`; `infrastructure-service.ts:92` | source-verified |
| Combined | structures bucket = 500,000 + 400,000 = 900,000 against 400,000 cash | `src/farmbench/engine/scoring.ts:818-830` | source-verified |
| Detailed NAV | the same bucket is the single total input; the audit fields do not repair the double count | `src/farmbench/engine/scoring.ts:1004-1045` | source-verified |
| Sale tool | `sell_structure` removes the `structures[]` entry, clears housing/lay-up/protected seams, and pays net proceeds | `src/farmbench/tools/registry/structures.ts:173-337` | source-verified |
| Sale omission | the linked `extendedSystems.infrastructure.assets` record is **not** removed by the sale or by `clearProtectedStructureSeams` | `src/farmbench/tools/registry/structures.ts:313-337`; `src/farmbench/engine/protected-cultivation.ts:173-202` | source-verified |
| Rebuild | `buildFlowerCoolerStructure` throws `RangeError` on the retained asset id (uncaught in the tool handler) | `src/farmbench/engine/infrastructure-assets.ts:588-595`; `tools/registry/structures.ts:383-420` | source-verified |
| Invariant | `assertInfrastructureState` does not relate assets to structures, so the orphan passes | `src/farmbench/engine/infrastructure-assets.ts:3073-3214` | source-verified |

## Finding FC-C1 (Critical) — building the cooler mints 500,000c of NAV

`buildFlowerCoolerStructure` appends a structure priced at 500,000c and an infrastructure asset priced at 400,000c for one 400,000c cash outlay. `computeNav` sums both into the structures bucket, so NAV rises by 500,000c the moment the cooler is built (holding basis; +50,000c even after the forced 0.5 structures haircut). This is a score mint, not just a valuation quirk: the structure alone is already priced above its cost.

**Fix.** One physical asset, one NAV carrier. Either price the linked `flower_cooler` asset at zero in `infrastructureAssetNavValueCents` (keep it for failure/inspection only) and let the structure carry the mark, or drop the structure's `fullResaleValueCents` to the residual and let the asset carry it. Align the retained carrier to the 400,000c cost (or document the premium deliberately). Add an invariant that a structure and its `infrastructureAssetId` cannot both contribute NAV.

**Regression.** Positive: building a 400,000c cooler changes total NAV by the intended mark only (≤ 0 for a cost basis), and `structures` equals the single carrier. Negative: a repair still writes the one carrier down and restores it.

## Finding FC-C2 (Critical) — selling the structure strands the asset, retains NAV and breaks a rebuild

`sell_structure` pays proceeds and removes the structure, but leaves `flower_cooler_asset` in infrastructure state. The asset keeps contributing ~400,000c NAV with no structure behind it (a ghost asset), keeps appearing in status, and can still be repaired for 15,000c with no service. A subsequent `build_structure flower_cooler` throws `RangeError` on the retained asset id, which the dispatcher classifies as a harness fault.

**Fix.** In the structure-removal path, also remove the linked asset (filter `extendedSystems.infrastructure.assets` by `structure.infrastructureAssetId ?? structure.id`) and re-apply service derates; add an invariant that every `flower_cooler` asset is either structure-linked or explicitly standalone.

**Regression.** Positive: after selling an empty cooler, NAV drops to cash + proceeds with no `flower_cooler_asset` remaining, and a rebuild succeeds. Negative: other infrastructure assets are untouched, and a loaded cooler still refuses the sale.
