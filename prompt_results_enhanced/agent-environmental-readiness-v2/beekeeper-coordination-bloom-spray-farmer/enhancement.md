# Enhancement - beekeeper-coordination-bloom-spray farmer

Re-derived from current source. No original report, source, test, catalog or `lat.md` file was modified. Runtime not re-probed.

## Per-claim disposition

| ID | orig severity | disposition | corrected severity | evidence (file:line) | fix assessment | improved fix (short) |
|---|---|---|---|---|---|---|
| F36-01 | Medium | Confirmed | Medium | `engine/crop-quality.ts:2036-2042`; caller `engine/crop-completion-harvest.ts:1079-1099`; gates `engine/bees.ts#requiredHivesPerAcre` `:650`, `#effectiveHives` `:783` | Needs improvement | The proposal calls `requiredHivesPerAcre(acres)`, but the helper takes a **cropId**; use `requiredHivesPerAcre(cropId) * acres` and pass live colony count/health from `effectiveHives`. |
| F36-02 | Medium | Confirmed | Medium | `engine/bees.ts:1622-1626` (`hivesAdjacent: true` at `:1623`); daily path `:1151-1158` | Needs improvement | `driftExposure` is not in scope in the contract block; derive adjacency from the hive seam field / nearest hive distance, and do not conflate the contract field with the hive field. |
| F36-03 | Low | Confirmed | Low | `engine/sprayer-hygiene.ts:775-805` (field `:783-785`, apiaryId stored `:790-796`); `apiaryId` consumed nowhere (`:79`, `:793` only) | Needs improvement | There is no apiary entity id in state (`ApiarySeamState` has colonyId/siteKind/standId, `foundation-seams.ts:454-464`); validate against colony ids or a real site/stand id, or drop `apiaryId` from the contract. |
| F36-04 | Low | Corrected | Medium | `engine/sprayer-hygiene.ts#pollinatorNoticeActive` `:867-883`; consumers `engine/bees.ts:1112-1114`, `:1606-1608`, `engine/crop-operations.ts:1011-1021` | Valid as written, blocked on identity | Re-grade to Medium (prompt's own caveat grades field-wide protection Medium). First define what `apiaryId` means (F36-03), then match it against the exposed colony's identity. |
| F36-05 | Low | Confirmed | Low | `engine/bees.ts:1153-1156` (`floweringFieldIds.has(targetFieldId) || inNectarSeason`) | Valid as written | Use the field's live stage only; if wild colonies need in-season conservatism, scope it to colonies with no seam. |
| NEW-BK-01 | - | New | Medium | `engine/bees.ts:1110-1114` (`targetFieldId = seam?.fieldId ?? sprayFieldId`) vs drift source `:1115-1127` | - | Match the notice to the **sprayed** field for `coordinated`; keep the hive field only for adjacency/fallout. |
| NEW-BK-02 | - | New | Low | `engine/bees.ts:1609-1626`; evidence `engine/apiary-gates.ts#contractBloomSpray` `:144-175`; stage data exists at `crop-completion-harvest.ts:1079-1083` | - | Determine `bloomSpray` from the stage at application (work-order effect data), not from the field's current flowering at settlement. |

## Stage-level claims re-checked

| Claim | Disposition | Evidence |
|---|---|---|
| `pollinatorAllowed` blocks bloom-restricted labels when bloom + foraging | Confirmed | `engine/application-constraints.ts:448-456`, gate `:618`, reason `:1550` |
| `driftOffTarget` is direction-aware | Confirmed | `application-constraints.ts:463-469`, gate `:531`, `:1495` |
| `spray_adjacent` has the smallest standoff (90 m) and highest exposure | Confirmed | `engine/bees.ts:187-191`, `:194-219`, `:1115-1127` |
| Drift health loss is applied and persisted | Confirmed | `bees.ts:1148-1158`, `:1253-1258`, `:1419-1434` |
| `beekeeperFallout` docks standing and fee only when uncoordinated | Confirmed | `engine/apiary-quality.ts:1009-1026`; callers `bees.ts:1151-1159`, `:1622-1626` |
| A notice suppresses drift damage and avoids the 0.9 efficacy penalty | Confirmed | `bees.ts:1131-1135`; `engine/crop-operations.ts:1011-1021` |
| `nearestSensitiveNeighbour` feeds siting | Confirmed | `engine/community.ts:899-914`; `bees.ts:1101-1109` |
| Low-drift certification uses a 15 m buffer | Confirmed | `engine/certifications.ts:303-329` |

## What changed and why

- All five original findings reproduce at their cited symbols. The differences are severity and fix quality:
  - F36-04 is re-graded Low -> Medium because notice protection is field-wide *and* the `apiaryId` it records is dead data; one coordinated notice shields unrelated hives, which is the prompt's own [Medium] caveat.
  - F36-01's fix is arithmetically wrong as written (`requiredHivesPerAcre` is crop-keyed); the defect itself is real.
  - F36-02's fix references a variable that does not exist in the contract settlement block and risks using the contract field as if it were the hive field.
  - F36-03's fix presumes an apiary identity that state does not have.
- New: NEW-BK-01 (`coordinated` keyed to the wrong field) and NEW-BK-02 (settlement-time flowering instead of spray-time stage). Both are in the same `bees.ts` block as F36-02, so they should be fixed in one pass.

## Cross-report notes

- Root causes: **RC1** (observation without enablement), **RC2** (hazard not carried precisely to settlement), **RC3** (dead caller data trusted at a boundary).
- Collisions: F36-02, NEW-BK-01 and the daily/contract `targetFieldId` logic all touch `bees.ts:1110-1114` and `:1599-1626`; applying their fixes independently could produce contradictory notice semantics. F36-03 and F36-04 both require the same `apiaryId` identity decision - do them together. Shares `driftExposureForPlacement` with the bee-foraging report (placement stage), so any change to standoff semantics affects both.
