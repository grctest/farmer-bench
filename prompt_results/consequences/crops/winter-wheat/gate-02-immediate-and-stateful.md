# Gate 2 — Immediate and stateful

**Verdict: Pass.** Each omission's first effect is a change to persisted stand, vernalization, field, work-order or lot state.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `terminate_crop`, `manage_storage`, `store_grain`, `sell_spot`. |
| Registration and availability predicate | Same registry entries as gate 1; all phase-legal in `M/A/E` (harvest is `*`). |
| Handler | `createPlantingWorkOrder`, `createSprayWorkOrder`, `createFertilizerWorkOrder`, `createHarvestWorkOrder`, `createTerminateWorkOrder`, `manage_storage` actions. |
| Engine mutation | `createCropStand` writes `vernalizationIncluded: true` and `vernalizationHours: 0` (`phenology.ts:472-473`); `advanceCropStandTick` adds the Night chill delta (`phenology.ts:725-768`); `advanceZoneTick` does the same per zone (`crop-zones.ts:793-799, 856-870`); kill writes `stage: 'failed'`, `deathCause`, `cumulativeQuality ≤ 0.02` (`agronomy.ts:1922-1935`, `crop-zones.ts:760-773`); harvest removes the stand and mints lots (`crop-completion-harvest.ts:452-471, 1407-1431, 1661-1666`; `crop-zones.ts:1476-1485`). |
| Scheduler/Night caller | Agronomy system every phase; Night chill is credited only on the Night phase (`agronomy.ts:2001-2010`, `crop-zones.ts:856-860`); scheduler completion runs the harvest/terminate commits. |
| Persisted state | Before planting: no stand, seed inventory and cash. After planting: stand with `vernalizationHours: 0`, `gddAccrued ≥ 0`, `stage: 'planted'`, `valuation`, `qualityHistory`; seed consumed or seed expense posted with `seedSettled: true`. After a cold Night: `vernalizationHours` rises. After a kill: `stage: 'failed'` with a death cause. After harvest: stand absent, grain lot `L-<order>` (or `L-<field>-<zone>-<crop>-Y<year>`) plus `L-<order>-STRAW[-<zone>]`, residue reduced, history row with yield. |
| Observation/alert | `get_field_status` stand fields incl. `vernalization` readout; `crop:frost` alert only when persisted `frostDamagePct ≥ 0.2`; failed stand visible as `stage: failed`. |
| Recovery action | `terminate_crop` on the failed stand, then `plant_field`; `manage_storage` for a wet lot. |
| Buyer/disposal gate | None at the first mutation; sale gates read the lot later. |
| Ledger/NAV settlement | Seed expense or seed inventory draw posts at booking; field work posts fuel/wear at completion; the stand enters NAV as growing crop; a failed stand prices at zero (`crop-valuation.ts:42-67`, `zone-nav.ts:28-33`). |
| Exact source symbols | `createCropStand`, `advanceCropStandTick`, `stageForStandGdd`, `advanceZoneTick`, `evaluateCropKillGates`, `harvestZone`, `harvestToInventory`. |
| Evidence class | source-verified. |

## Omission-by-omission first effect

| Omission | First persisted mutation | Stateful? |
|---|---|---|
| Plant late (after Oct 5) | Stand created with lower `plantingFitness` from the calibrated late tiers (whole-field) or the legacy slope (zones); no refusal. | Yes — `plantingFitness` is persisted on the stand and prices yield. |
| Warm autumn leaves vernalization short | `vernalizationHours` grows slower (3.6/night above 7 C soil); stage held `vegetative`. | Yes — irreversible counter persists across the year boundary. |
| Miss Feekes spray | No spray record; at harvest `sprayedAtHead` false → disease grade/value factor. | Yes — the lot's grade snapshots the outcome. |
| Winterkill | Stand `stage: 'failed'`, `deathCause: 'frost'`, quality collapses. | Yes — blocks harvest until terminated. |
| No harvest past Jul 20 | Stand stays `mature`; `shatterPct` keeps rising at Night (whole-field) or the lot prices delay at the next zoned cut. | Yes — stand and its quality history persist. |
| Damp bin | Lot gains `wetHoldingHours`, `storageQuality`, and shrinks/regrades at Night. | Yes — written on the lot, read by every outlet. |

No first effect in this list is a notice-only change: every row writes a field, stand or lot that a later settlement reads.
