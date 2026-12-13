# Stage 10 - Resale, auction and NAV

Verdict: **Partially functional** (source-verified). Findings G2-04, G2-05.

## Claim under test

The climate seam is not an asset, but protected-cultivation structures are. `resaleValueAtCondition`/`auctionRealisedGrossCents` are live callers for those structures; sale price is source truth; cash and NAV post once. A storm-damaged structure is worth less; disposal removes it from inventory while the field seam is cleared through a distinct climate-disable path; `scoreFarmRun` counts both correctly.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Structure asset | `buildProtectedStructure` appends a `state.structures` entry with `resaleValueCents: costCents` and no full-condition basis (`protected-cultivation.ts` 270-282) | source-verified |
| Sale | `sell_structure` (`structures.ts` 176+): condition-scaled gross, 3% + 15,000c, one post, removes the structure and calls `clearProtectedStructureSeams` | source-verified |
| Condition pricing | `machinery.ts#resaleValueAtCondition` 541-552 | source-verified |
| NAV | `scoring.ts#structureNavBasisCents` 454-461; `#structureWriteDownCents` 463-483; summed 826 | source-verified |
| Disable path | `manage_greenhouse action=disable` -> `disableGreenhouseClimate` -> `clearProtectedStructureSeams` (removes field cover/climate and the protected record) | source-verified |
| Storm damage | Structure condition lowered by `applyStructureWeatherDamage` | source-verified |

## G2-04 (Medium): disabling the greenhouse leaves the structure asset in NAV

`clearProtectedStructureSeams` (`protected-cultivation.ts` 170-205) removes the field's `protectedStructure`/`greenhouseClimate` and the `protectedStructures` record, but it never removes the matching entry from `state.structures`. After `manage_greenhouse action=disable`, the capital asset remains counted in NAV (and saleable through `sell_structure`, which would then find no seam to clear) even though the cover, climate, yield benefit and nightly energy are gone. The sale path is consistent only because it filters the structure itself first.

Fix: have `disableGreenhouseClimate` remove the matching `state.structures` entry (or refuse disable and direct the agent to `sell_structure` for disposal). Positive regression: disable removes the structure from NAV and from `get_protected_structure_status`. Negative: enable after disable creates exactly one structure.

## G2-05 (Medium): protected-structure NAV anchor exceeds the cash realisation and ignores damage until a write

With no `fullResaleValueCents` stamp, NAV carries the build cost while a same-day sale nets `cost - 3% - 15,000`; after storm damage without a condition write, NAV stays at the anchor while the sale quote falls.

Fix: stamp the full-condition basis at build or price NAV from the condition-scaled disposal basis. Positive regression: opening NAV equals the net sale quote. Negative: a storm-damaged structure values below a sound one in both views.

## Notes

- The climate seam itself is correctly not an asset: it has no resale.
