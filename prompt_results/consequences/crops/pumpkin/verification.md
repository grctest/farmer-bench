# Verification — pumpkin

## Evidence identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary assertions), single realism mode with `realism_v1` only where zone/grid frost or humidity seams matter. Repository `main` at `4c62961e38f42ee96f835bfa86c49eb29e50672b` with a dirty working tree; all source reads are the working tree. Runtime **not re-probed**.

## Authorized probe evidence

None. No probe was authorized for this audit. `engine/authorized-probe.ts#assertProbeAuthorized` was never invoked, no dispatcher call was recorded, and no `.audit-probe-work` artifact was produced or read as evidence. No tests, lint, typecheck, `lat check`, full checks or live model providers were run.

## Source-derived checks

| # | Claim | File / symbol | Result |
|---|---|---|---|
| 1 | Catalog identity: 1,100 GDD at 10/32 C, plant May 10–Jun 10, optimum May 15–30, harvest Oct 1–20, 25,000 lb/ac, 4 ¢/lb, 1.5 lb/ac, 0.85 final stand, `strong` pollination, `pollination_dependent` | `catalog/data/crops/pumpkin.json`; `catalog/schemas.ts#CROP_IDS` includes `pumpkin` | Confirmed (committed-artifact) |
| 2 | Produce holding profile 168–336 h, safe 10–13 C / 70–75 % RH | `catalog/data/grain-handling.json:248-268` | Confirmed (committed-artifact) |
| 3 | Pumpkin is a specialty crop but not storage-sensitive | `catalog/crops.ts#SPECIALTY_CROP_IDS` (219-229), `#STORAGE_SENSITIVE_CROP_IDS` (256-267) | Confirmed |
| 4 | Seed population 2,500–12,000 seeds/ac; 3,500 seeds/lb | `catalog/seed-populations.ts` (80, 143-147) | Confirmed |
| 5 | Planting slope optimum day 142, slopes 0.003/0.006, soil gate 12 C | `engine/timing-curves.ts#PLANTING_SLOPES.pumpkin` (127-134) | Confirmed |
| 6 | Final planting day 160; post-deadline planting is `void_uninsured` with 0.7 fitness | `timing-curves.ts` (971, 1020-1033); `crop-completion.ts:861-868` | Confirmed |
| 7 | Pumpkin is not in the calibrated planting table, so the legacy slope applies | `timing-curves.ts#calibratedPlantingCropForCrop` (387-399) | Confirmed |
| 8 | Cold seedbed below 12 C is a hard refusal, not only a warning | `tools/registry-work-order-planting.ts#plantingSeedbedAssessment` (208-224) + `varieties.ts#germinationFactor` (360-375) | Confirmed |
| 9 | Frost hardiness 2 C; pumpkin is frost-tender | `engine/weather.ts#FROST_CROP_HARDINESS_C` (55-56), `#isFrostTenderCrop` (98-100) | Confirmed |
| 10 | A non-mature pumpkin stand is hard-killed at ≤ −0.2 C (gap 2.2 on the 2.2 slope) | `crop-kill-gates.ts#frostKillGate` (48-60), `timing-curves.ts#frostKillFactor` (250-266) | Confirmed |
| 11 | A mature stand skips the kill gates | `crop-kill-gates.ts#evaluateCropKillGates` (140-148) | Confirmed |
| 12 | Frost fruit-injury: 4 points per sub −1 C night, cap 40; grade B at ≥10, C at ≥25 | `crop-quality.ts#pumpkinFrostInjuryPct` (2166-2173), `#pumpkinFrostGradeCeiling` (2176-2183) | Confirmed |
| 13 | Harvest frost injury counts only the last 14 days and ignores the persisted stand `frostDamagePct` | `crop-completion-harvest.ts` (790-799, 886-907); `crop-zone-commit.ts` (408-432) | Confirmed (F-05) |
| 14 | The pumpkin frost alert uses `'farmbench'` rather than the run seed | `observe-alerts.ts` (279, 1568-1571) | Confirmed (F-09) |
| 15 | Produce holding is advanced at Night with clamped loss and a 10 C chilling gate | `crop-quality.ts#produceHoldingLoss` (798-847), `#advanceStoredCropQuality` (1410-1452); `agronomy.ts` (2194-2201) | Confirmed |
| 16 | `hold_produce` writes caller temperature/RH for any produce lot with no structure link or cost | `tools/registry/storage.ts` (3126-3224) | Confirmed (F-03) |
| 17 | Grades `B`, `C`, `immature`, `chilled`, `rotted`, `sample` all have discounts | `grade-discounts.ts#GRADE_DISCOUNTS` (15-67) | Confirmed |
| 18 | The produce rot writer emits `'rotted'`, while the unsound set contains `'rotten'` | `crop-quality.ts:845`; `food-safety.ts:530-539` | Confirmed (F-06) |
| 19 | Pumpkin is contract-discounted and strict; without an open contract the sale is refused | `timing-curves.ts` (1042-1091); `market-sale-paths.ts` (582-587) | Confirmed |
| 20 | `fresh_pumpkin` names three documents, pays 1 ¢/unit, and has no crop list or grade gate | `specialty-contracts.ts` (888-912); `markets-specialty.ts` (1255-1403) | Confirmed (F-01) |
| 21 | `file_specialty_document` stores a document string with no evidence check | `markets-specialty.ts` (562-615) | Confirmed (F-01) |
| 22 | Hand-pick crew gate exists only on the whole-field branch | `registry-work-order-harvest.ts` (577-601) vs (675-979) | Confirmed (F-02) |
| 23 | Activation never re-checks a hand crew | `registry-work-order-activation.ts#activateOperationWorkOrder` (132-1040) | Confirmed (F-02) |
| 24 | No catalog machine lists `pumpkin` in `crop_scope`; combines publish `[]` and activation treats `[]` as covering nothing | `catalog/data/equipment.json`; `machine-capability.ts` (520-560) | Confirmed (reachability note) |
| 25 | Contractor harvest bypasses activation but requires a whole-field `field.cropStand`; zoned planting writes only zones | `machinery/hire-contractor.ts` (866-994); `crop-zone-commit.ts#writeZones` (211-240) | Confirmed |
| 26 | Pumpkin is absent from `WATER_STRESS_KY`, so no ET-deficit Ky applies | `yield.ts` (199-250) | Confirmed (F-08) |
| 27 | Pollination is applied to growth and again to harvest value, with harvest-day hives/weather | `phenology.ts` (818-824); `crop-completion-harvest.ts` (217-249, 1323-1330) | Confirmed (F-04) |
| 28 | Unharvested marker: `unharvested_pumpkin`, 0.06 per marker, floor 0.82, folded into planting fitness | `field-history.ts` (689-777); `crop-completion.ts` (845-857) | Confirmed |
| 29 | No year-boundary clear of an annual stand; only perennial expiry | `crop-completion.ts` (1871-1879); `clock.ts#advancePhase` (99-131) | Confirmed |
| 30 | A healthy mature stand cannot be terminated | `registry-work-orders.ts#terminationAllowedForStand` (221-228) | Confirmed |
| 31 | A produce lot can be moved into a grain bin through `manage_storage action=move` while `store_grain` refuses it | `storage.ts` (1868-2047 vs 2448-2477) | Confirmed (F-07) |
| 32 | Post-harvest premium is independent of the capped grade | `postharvest.ts` (616-651, 676-699) | Confirmed (F-11) |
| 33 | Pumpkin has no RMA insurance profile | `calibrated-finance.ts#RMA_CROP_PROFILES` (134-206) | Confirmed |
| 34 | Opening field is zoned (two strips) and planting always takes the zoned path | `scenario.ts#buildOpeningStripZonesForField` (322-368, 731-750); `registry-work-order-planting.ts` (826-840) | Confirmed |
| 35 | Every catalog machine row carries a defined `crop_scope` array (the schema requires it), so the activation scope check cannot be skipped for any machine; no row includes `pumpkin` | `catalog/equipment.ts#MachineSchema` (144-150); `catalog/data/equipment.json` | Confirmed (F-00) |

## Source-derived arithmetic

These are calculations over published constants, not run results.

**Thermal time (monthly normals, base 10/upper 32).** Normal GDD/day: May 7, June 12, July 14, Aug 13, Sep 8.5, Oct 4. Maturity is `STAGE_GDD_FRACTIONS.mature` = 0.95 × 1,100 = 1,045 GDD.

| Planting | GDD by Oct 20 | 1,045 GDD reached |
|---|---|---|
| May 10 | 1,686 | Aug 8 |
| May 20 | 1,616 | Aug 13 |
| Jun 10 | 1,424 | Aug 28 |
| Jun 20 | 1,304 | Sep 9 |
| Jul 1 | 1,172 | Sep 25 |
| Jul 10 | 1,046 | Oct 20 |
| Jul 20 | 906 | never |

So "after Jun 10" alone does not put the stand at frost risk; a July 10+ planting does. This bounds the N1 claim.

**Frost fruit-injury.** 3 sub −1 C nights = 12 % → quantity × 0.88, grade B, value × ~0.91; 7 nights = 28 % → quantity × 0.72, grade C, value × ~0.79; 10+ nights = 40 % (cap) → quantity × 0.60, grade C, value × 0.70.

**Holding loss.** At 336 h: base 0.22. At 4 C: chill 0.24, wet/dry 0, total 0.46. At 20 C: heat 0.21, total 0.43. At 90 % RH: wet 0.15, total 0.37. At −5 C: chill 0.30 (cap), `chillingPct` 30, total 0.52. The total is capped at 0.85, and the value multiplier is `(1 − loss)/(1 − prior loss)` per night.

**Budget.** 21,250 lb/ac potential (25,000 × 0.85 soil B) × q (0.5/0.7/0.85) at 4 ¢/lb, plus 1 ¢/lb programme premium, minus 63 ¢/ac seed, 120 ¢/ac hand crew and 27 ¢/ac lease gives $321/$534/$693 per acre (see gate 10). The central case is positive; the contract gate is the binary risk.

**Pollination ceiling.** 40 acres × 1 hive/ac requires 40 hives; `max_colonies` is 30, so coverage ≤ 0.75 and the strong-pollination factor is at most ≈ 1.075, not 1.15.

**Pollination booking posting (not used in the budget).** `registry-apiary-contracts.ts` accepts a contract by posting `cash` **debit** and `custom_work` **credit** for 25 % of the fee (lines 520-540) while refusing on insufficient cash (470-480). Since `cash` is an asset whose normal direction is debit (`ledger.ts#accountBalanceCents`), the posting reads as a cash increase at acceptance and a cash decrease at cancellation (298-318). The two statements cannot both be right; the exact sign needs an authorized probe or owner review.

## Replay and year-boundary assertions (to run when authorized)

1. **Unharvested carry.** Omit the hand-pick, `end_day` past day 365: assert the stand is still present, `unharvested_pumpkin` is in `fieldHistory`, and a successor pumpkin planting has `plantingFitness` ≤ 0.94 of the marker-free case (floor 0.82).
2. **Frost memory.** Frost a mature stand, harvest 20 days later: assert `pumpkinFrostInjuryPct` is unchanged from the day of the frost (after F-05) and the lot quantity/grade carry the injury.
3. **Holding decay.** Hold a lot at 4 C for 7 days: assert `storageQuality.chillingPct > 0`, `grade = 'chilled'`, and `settledLotPriceCents` below the 12 C case at every outlet.
4. **Warm/wet rot.** Hold at 20 C / 90 % RH for 14 days: assert `rotted`, `storageLossPct ≥ 0.2`, and the unsound gate refuses donation (after F-06).
5. **Contract gate.** No contract: `sell_spot`, `sell_direct` and `settle_specialty_contract` all return `NO_CONTRACT` with `sign_forward_contract`/`sign_specialty_contract`, not a silent discount.
6. **Programme premium.** A rotted lot under `fresh_pumpkin`: after F-01 the premium is zero; before F-01 it is `quantity × 1 ¢`.
7. **Hand crew.** Harvest pumpkin with no crew: after F-02 the order refuses/queues; before F-02 it completes.
8. **Second season.** Harvest, replant the same field in year 1 (730-day horizon): assert a new stand and a rotation warning, and that year-0 history is still within the 4-season bound.
9. **Replay.** Re-invoke a settled specialty sale with the same call id: assert the dispatcher returns the cached result and no second posting; re-invoke under a new id: assert `ALREADY_SETTLED` or `UNKNOWN_LOT`.

## Explicit non-re-probed statements

- No dispatcher success is asserted; reachability is source-derived.
- No economic figure is a realized outcome; the budget is arithmetic over catalog constants with stated assumptions.
- Seeds 2 and 3 and 730-day runs were not executed.
- No snapshot restore, replay, or year rollover was executed.
- No probe, test, lint, typecheck, `lat check`, full check or provider was run.
