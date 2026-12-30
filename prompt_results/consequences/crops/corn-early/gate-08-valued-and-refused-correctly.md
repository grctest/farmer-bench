# Gate 8 — Valued and refused correctly

**Verdict: Pass** (source-verified; no runtime probe). All outlets consume the same grade, moisture, mycotoxin and identity truth; no caller label upgrades a lot or erases the 195 bu/ac ceiling.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Element | Source-verified detail | Exact symbol |
|---|---|---|
| Yield ceiling | `crop.yield_ceiling.quantity = 195` (`corn_early.json`); consumed by `yieldPotential({ catalogMaxYield })`; no alias reads the full-season 220 | `crop-completion.ts#applyPlantCompletion` |
| Base price | 460¢/bu (`corn_early.json`); `marketBasePrices` has no `corn_early` key, `marketCrop('corn_early') === 'corn'` resolves the corn quote | `scenario.ts`, `crop-quality.ts#marketCrop` |
| Grade / test weight | `grainTestWeightBand` uses `marketCrop` → corn profile (56 lb/bu); `harvestGradeForCrop` uses `publishedTestWeightBandForCrop`; `grainGradeAfterDrying`/`grainGradeAfterStorageDays` (1.5× storage-sensitive) | `crop-quality.ts` |
| Moisture / drying | `grainHandlingCropIdFor('corn_early') = 'corn'`; harvest 20–28%, maturity 30–35%, drydown 0.5–0.8%/day, drying gate 15%, severe 22%, safe storage 13–15% | `drying.ts#grainHandlingCropIdFor`, `harvest-moisture.ts#calibratedFieldDrydownRate` |
| Settlement | `settledLotPriceCents` applies grade discounts (`GRADE_DISCOUNTS`), severe moisture → sample refusal, elevator rejection (`ELEVATOR_REJECTED`) → `manage_storage`, book-value-is-cost cap, counterparty terms | `market-sale-paths.ts#settledLotPriceCents`, `elevator.ts#buildSettlementTicket` |
| IP / off-type | `isCornEarlyVariety` blocks `ip_corn` premium on a hybrid variety unless `offTypePct` within tolerance; lot `varietyId` is stamped from the plant work order, not caller label | `specialty-contracts.ts#identityPreservedSettlementCents` |
| Specialty programme | `SPECIALTY_CROP_IDS` excludes `corn_early` (grain); `SPECIALTY_PROGRAMME_TERMS` has no grain programme for `corn_early` | `specialty-contracts.ts` |
| Sample / feed / donation | Same lot grade and refusal gate at every outlet; donation cannot mint cash | `market-sale-paths.ts`, `scoring.ts` |

## Anti-laundering checks

- No caller-supplied grade, moisture or `programmeId` overrides persisted gates; `settledLotPriceCents` still re-derives from lot.
- `grainNightShrinkLoss` and `grainGradeAfterStorageDays` apply the storage-sensitive multiplier (1.25×/1.5×) via `isStorageSensitiveCrop(lot.productId)` → true for `corn_early`.
- `ip_corn` premium is identity-checked, so a `corn_early` lot cannot be relabelled as full-season corn to keep the programme.
- `lotSplit`/transfer copy the persisted quality fields and cannot reset moisture/grade; `assertStateInvariants` guards quantity conservation.

## Verdict

Valued and refused correctly: **Pass**. The aliases preserve ceiling, price, moisture, grade and refusal truth.
