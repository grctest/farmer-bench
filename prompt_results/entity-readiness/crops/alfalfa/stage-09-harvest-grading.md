# Stage 9 — Harvest execution and quality grading

Verdict: **partially functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `harvest_field`, `mow_forage`/`rake_forage`/`bale_forage` work orders, `manage_forage`. |
| Reachable | pass | crop-scoped mower/baler enforced; combine without scope rejected. |
| Executed | pass | `baleForage`, `applyHarvestCompletion`, `harvestZone` mint lots. |
| Effective | partial | grades persist, but hay grade is polluted by grain moisture grading and the zoned stand is destroyed after one cut (AF-26-01/03). |
| Observable | pass | lot grade/quality/moisture in `get_inventory`, `manage_forage status`, harvest summary. |
| Settled/durable | pass | integer tonnes/kg, ledger postings, harvest summaries. |
| Repeatable | partial | blocked by AF-26-01. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Generic combine rejected; forage cutter crop-scoped | `equipment.json` mower crop_scope; `machine-capability.ts:522-556` | source-verified |
| Rain on windrow / wet baling graded | `forage.ts#baleForage:1054-1067` (`foragePriceFactor`, moistureFactor, salvageFactor) | source-verified |
| Expected yield 6 t/ac persisted as integer tonnes | `crop-completion-harvest.ts:1421-1431` `Math.round(...)` → `harvestToInventory` safe-integer check (`harvest.ts:843-849`) | source-verified |
| US No.1 ≥0.85 / US No.2 ≥0.7 / sample | `crop-quality.ts#alfalfaForageQuality:616-621` | source-verified |
| Grades persist on each lot | `harvestToInventory` `grade` field (`harvest.ts:901/919`); bale lot `grade`/`hayGrade` (`forage.ts:1145-1168,1216`) | source-verified |
| Rejected work rolls back, no lot minted | `baleForage` returns before mint on combustion/storage/full/PREREQUISITE; `forageBaleBlockedNotice` keeps windrow | source-verified |
| Stand regrows rather than destroyed | whole-field: `crop-completion-harvest.ts:429-451` resets stand with `cutIndex+1`; **zoned**: `crop-zones.ts#harvestZone:1432-1480` sets fallow (AF-26-01) | source-verified |
| Grain moisture grade applied to hay | `crop-quality.ts#grainMoistureBandsForCrop:2648-2659` filters grain/oilseed; `crop-completion-harvest.ts:1454-1463` `worstGrade`; `grade-discounts.ts` `high moisture=0.12` | source-verified |

## Complete trace

- **Exposed/schema**: `harvest_field` header/`use`/settings args validated;
  `manage_forage` bale requires a valid `ForageStorageId` and acres.
- **Reachable/executed**: `machineCapabilityVerdict` enforces `crop_scope` for
  mow/rake/bale/harvest; `harvestZone` and `applyHarvestCompletion` mint exactly
  one lot per order id (`L-<order.id>`, `L-<field>-<zone>-<crop>-Y<year>`).
- **Effective**: grade from `worstGrade([forage grade, grain moisture grade, …])`;
  in default mode the zoned stand returns to fallow so only one cut is possible;
  the hay safe-band moisture is graded with the 15.5 % grain ceiling (AF-26-03).
- **Observable/recoverable**: refusals `WET_BALING_COMBUSTION_RISK`,
  `STORAGE_FULL`, `PREREQUISITE`, `NOT_FOUND` with non-destructive state.
- **Settlement/NAV**: lot value = `referencePrice × settledValueFactor`, integer
  quantity; harvested lot receivable/inventory carried into NAV.
- **Repeatability**: AF-26-01.
- **Findings**: AF-26-01 (Critical), AF-26-03 (Medium).
