# Stage 6 — Quality of service and enabling-tool gates

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Header-to-crop compatibility for hired harvest | `machinery.ts:2605-2656` (`headerCoversCrop`) | source-verified | Present, catalog-dependent |
| Combine settings, moisture/grade inside `applyCropWorkOrderCompletion` | `machinery.ts:2657-2696` (settings passed); `crop-completion.ts#applyCropWorkOrderCompletion:2633-2740` → `applyHarvestCompletion` | source-verified | Present |
| Caller cannot declare a perfect harvest by a label at booking time | `effectData` derived from field/catalog and caller settings only at later completion | source-verified | Present |

## Trace
For a mature stand with a catalog, the handler selects either a requested header or the first catalog row whose `kind`/`capabilities`/`crop_scope` cover the crop (`machinery.ts:2619-2629`), refuses an unknown or incompatible header with `IMPLEMENT_INCOMPATIBLE` (`2630-2656`), and forwards numeric combine settings (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`) into `effectData` (`2657-2696`). `applyHarvestCompletion` owns loss/dock math (`crop-completion.ts:2728-2739`), so the hired operation uses the same quality path as an owned combine. The synthetic order is stamped `contractorCombine:true` (`2689`).

Gap: when `context.catalog?.crops` is undefined the entire quality/effect block is skipped (`2605-2606`), yet the charge still posts — see stage 2 / CH-02. The observation names `advance_one_day` on `CROP_NOT_MATURE` (`2589`).

## Verdict
**Partially functional** — gates are live when the catalog is present; a catalogless invocation charges without them.
