# Stage 7 - NAV, decommission and resale

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the 60% resale share, the decommission payable and the capacity factor reach `computeNav`/`computeDetailedNav` exactly once, and does converting a field remove its crop NAV without double-counting the structure?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `convert_field_to_energy` (book), `retire_enterprise` target `energy` (discharge), `get_nav_breakdown` (read). |
| NAV authority | `computeNav` / `computeDetailedNav` (`src/farmbench/engine/scoring.ts`); structure sum at `:824-830`; condition write-down at `:603-611`; obligations at `:1575-1606`; assembly at `:918-1035`. |
| Resale share | `DIVERSIFIED_RESALE_SHARE = 0.6` (`diversified-enterprises.ts:268`); structure written at `round(capital x 0.6)` (`:764`). |
| Disposal quote | `diversifiedDisposalProceedsCents` returns `structures[].resaleValueCents` once, no second condition factor (`:425-432`). |
| Decommission | Booked `capital x 0.1` to `accounts_payable` (`:723-740`); NAV reads it through `outstandingObligationsCents` (pooled payable); discharged only by `retireDiversifiedEnterprise` under `decommission-discharge:` once keys (`:1436-1464`), refused `INSUFFICIENT_FUNDS` when cash + proceeds cannot cover it (`:1398-1412`). |
| Capacity factor | `energyCapacityFactor` is used by `settleEnergyContracts` (`:901`) and by `uptimeConditionAdjustment` for automation assets (`scoring.ts:1225-1236`) - **not** by structure NAV. |
| Crop NAV removal | Conversion requires `field.cropStand === undefined` (`:651`), so growing-crop NAV for the field is already zero; the perennial/pond/enterprise NAV is not touched (stage 2). |
| Structure condition | `applyStructureConditionWrite` stamps `fullResaleValueCents` and recomputes resale; NAV prices the full basis and one write-down, netting to recorded resale (`scoring.ts:449-481`; `machinery.ts:574-586`). |
| Forced basis | `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` applies to the energy structure; the payable is not haircut. |
| Observation | `get_nav_breakdown` publishes bucket bases and labels (`NAV_BUCKET_BASES`, `navBasisLabels`). |
| Exact source symbols | `computeNav`, `computeDetailedNav`, `environmentalQualityBreakdown`, `outstandingObligationsCents`, `diversifiedDisposalProceedsCents`, `retireDiversifiedEnterprise`. |

## Trace

1. Conversion: cash -capital; structures +0.6 capital; payable +0.1 capital -> holding NAV change = -0.45 capital per acre (-450,000c/acre for solar).
2. NAV prices the structure from its recorded resale basis (or full basis plus one write-down) and the payable once inside obligations. No energy-specific NAV bucket exists, so nothing is counted twice.
3. Wear/wear-storms lower condition; resale and the write-down move together, so the net stays the recorded resale.
4. Retirement: proceeds +resale cash; each asset's payable discharged once; structure and site removed; `energyUse` cleared. Disposing at book value and discharging the payable is NAV-neutral (committed test `enh-energy-lifecycle.test.ts` asserts the identity).
5. If cash cannot cover the payable the retirement is refused, so no unattributed payable survives its asset.

## What holds

- The payable reaches NAV once and has one discharge path.
- The structure is a real NAV asset with the same id as the site, and it cannot be sold separately while the site lives.
- Crop NAV cannot double-count because conversion requires an empty stand.
- Disposal proceeds are condition-adjusted once.

## Gaps

- **Capacity factor never reaches NAV.** Generation derates linearly with condition; NAV follows the resale basis. Both are condition-derived but they are different curves, and the status tool publishes `conditionFactor` as if it priced the asset. The prompt's SO-02 remains a Low (documented inconsistency, no double count). EN-SOL-06.
- **Non-crop NAV persists after conversion** (perennial block, pond, easement...). EN-SOL-01.
- The conversion response's `navDeltaCents` (-330,000/acre) is not the NAV delta computed above (-450,000/acre): it adds one year's revenue as an asset. EN-SOL-05.

## Finding links

EN-SOL-01 (Medium), EN-SOL-05 (Low), EN-SOL-06 (Low).
