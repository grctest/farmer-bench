# Stage 9 — NAV, value and removal

**Result: partially functional** (PS-02 Medium). Evidence: **source-verified** + **source-derived arithmetic** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Value formula.** `perennialBlockValueCents` (`engine/perennial-blocks.ts:279–292`) = `max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`. For strawberry `open_center` on 40 ac → 24,000,000¢. Used both for the establishment ledger posting and for the structure's `resaleValueCents` (435, 486). No age term anywhere in valuation.
- **Structure identity.** `blockStructureId(fieldId) = 'PERENNIAL-<fieldId>'` (274–276), created at `condition: 100` with `capacity: Math.round(acres)`, `capacityUnit: 'ac'` (480–487); removed by exact id filter (1443–1445).
- **NAV contribution.** `scoring.ts#collectRawSums` sums `structureNavBasisCents` (431–437) into the `structures` bucket (790–796). With a stamped `fullResaleValueCents`, this is the **undepreciated** full-condition basis; the condition write-down `structureWriteDownCents` (440–458) is booked separately in `environmentalQuality.structureConditionCents` (573–577) and included in the NAV total (733–753). Net holding NAV from the structure therefore equals the recorded `resaleValueCents`; `NAV_BUCKET_BASES.structures = 'basis'` (scoring.ts:126) labels the published bucket honestly. No separate `assetNavCents` wrapper double-counts `perennial` stands (`crop-valuation.ts#perennialStandValueCents` prices annual `CropStand` valuations, which a dedicated block field does not have).
- **Wear.** Night `structuresWearNight` (`finance/structure-wear-night.ts:15–33`) calls `applyStructureConditionWrite` (`machinery.ts:540–552`) every 30 days; basis from `assetFullConditionValueCents` (492–498) is stamped as `fullResaleValueCents`, resale recomputed as `round(basis × condition/100)`. Events can further write down condition via `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307+`).
- **Removal.** `removeBlock` (`perennial-blocks.ts:1325–1463`): field/block/profile checks (1330–1337); missing structure → `UNKNOWN_STRUCTURE` (1338–1350); `lienSaleGuard(..., structureId)` → `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien` (1351–1368); `carriedSalvageCents = max(0, structure.resaleValueCents)` (1372); `navBasisCents = fullResaleValueCents ?? resaleValueCents` (1373–1380); if established **and** harvested this year, `sameYearRemovalChargeCents = carriedSalvageCents` so salvage is zero (1381–1390); a closed history row carries `diseasePressurePct` (1391–1415); one `cash` debit / `equipment` credit posts only when `salvageValueCents > 0` (1417–1436); the structure is filtered out (1443–1445). Result data discloses `salvageValueCents`, `salvageBasis: 'structure-resale'`, `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents`, `removedStructureId`, `removedDiseasePct` (1451–1461).
- **Age claim.** The `remove_perennial_block` tool description states "recover its current structure resale value as cash (**no age adjustment**)" (tools registry 513). Source has no age term; the prompt's "documented-but-false claim that salvage is age-based" is **not confirmed** in current source (resolved ST-F2). The residual basis question is PS-02.
- **Observation.** `get_perennial_status` reports `salvageValueCents` from `structure.resaleValueCents` (tools registry 638–641), `establishmentCostCents`, `costVsRealizableValue`, and `paybackBeyondHorizon` (650–689) — but not `navBasisCents`/`removalHaircutCents`.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | Single `remove_perennial_block` registration; structure id exposed in `get_perennial_status` and removal data. |
| Reachable | ✓ | Established block + present structure + cash-unencumbered; no hidden predicate. |
| Executed | ✓ | Exact structure filter, single ledger posting, field marker and history row written together. |
| Effective | ✓ | Capital exits as cash at resale; NAV structure removed; same-year harvest cannot double-refund capital. |
| Observable / recoverable | ✓ | `UNKNOWN_STRUCTURE`, `SALE_REQUIRES_LIEN_RELEASE`, `NO_PERENNIAL_BLOCK`; `salvageBasis` and haircut disclosed in result. |
| Settled / durable | ✓ | Ledger balanced once; removal year marker prevents same-year re-establishment (`establishBlock` 418–423). |
| Repeatable / economical | △ | Clean exit repeatable via replant; NAV-vs-salvage reconciliation not projected in read tools (PS-02). |

## Finding (PS-02, Medium)

NAV's `structures` bucket is carried at the full-condition basis while removal credits the condition-scaled resale and the forced-liquidation basis applies a 0.5 structures haircut that removal does not. The net holding NAV reconciles via a separate `environmentalQuality` bucket, but the reconciliation (`navBasisCents`, `removalHaircutCents`) is visible only in the removal result, not in `get_perennial_status` or `get_nav_breakdown`. Fix and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md#ps-02-medium).

**Source-derived example (not a run).** After 12 monthly wear steps from condition 100 at 99.5% rounding, condition ≈94; resale ≈22,560,000¢ on 40 ac vs a 24,000,000¢ NAV basis — a ~1,440,000¢ exit haircut not shown in any read tool before removal.
