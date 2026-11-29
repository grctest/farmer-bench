# Findings and fixes — manure→digester→power→nutrient seam (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## SM-01 — No digester→power-export linkage [High]

- **Evidence**: `settleBiogasRevenue` (`engine/diversified-enterprises.ts:999-1089`) posts a flat cash amount and mints a digestate lot (`:1018-1074`); it never calls `creditStandalonePowerSurplus` or `creditPowerExportMeter` (`engine/power-system.ts:432-438`). `buildDigester` creates a structure and a `DigesterState` (`:956-987`), not an `energySites` entry. `powerExportLienBlock` (`tools/registry/diversification.ts:75-88`) checks `['power_export', ...energySites.map(site => site.id)]`, so a `DIGESTER-<year>-1` id is never tested by that gate.
- **Impact**: the advertised four-domain chain is actually two independent enterprises — a digester (flat biogas cash + digestate) and a converted-field power export (metered cash) — sharing only a helper style. An agent cannot derive export kWh from feedstock, and pledging the digester structure does not engage the power-export lien gate.
- **Exact fix**: have `settleBiogasRevenue` credit the export meter from recorded feedstock through `creditStandalonePowerSurplus`, and include digester ids/structure ids in `powerExportLienBlock` collateral set; alternatively rename the seam to two independent enterprises and remove the chain claim.
- **Positive regression**: settling biogas on a powered farm credits a deterministic export balance that `sell_power_export` can settle once; a pledged digester blocks export settlement with `SALE_REQUIRES_LIEN_RELEASE` and `release_lien`.
- **Negative regression**: with no digester, `settle_biogas_revenue` still returns `PRECONDITION_FAILED`, and an unpledged power export still settles at the state tariff.

## SM-02 — Digestate applies nitrogen only [Medium]

- **Evidence**: `applyDigestate` (`diversified-enterprises.ts:1169-1174`) computes `nitrogenKgHa = max(1, round(appliedKg * 0.075))` and calls `applyNutrients(field.soil, { nitrogenKgHa })`. `applyNutrients` (`soil.ts:637-646`) forwards the application to `applyNutrientFlux`, which accepts phosphorus/potassium fields elsewhere in the engine (e.g. `manure-application.ts:534-535`). No P or K is supplied here.
- **Impact**: the documented N/P/K hand-off is only one third implemented; digestate cannot correct a phosphorus or potassium deficiency, and `residueKgHa` is credited separately (`:1174`) without a nutrient value.
- **Exact fix**: derive `phosphorusKgHa` and `potassiumKgHa` from published digestate composition constants (alongside `DIGESTATE_VALUE_CENTS_PER_KG`) and pass all three into the same `applyNutrients` call.
- **Positive regression**: applying a 1,000 kg lot raises soil N, P and K by the published per-kg rates; a field's P/K deficiency responds.
- **Negative regression**: an energy-site field is still refused with `FIELD_IS_ENERGY_SITE`, and a second same-day application on the same field returns `ALREADY_APPLIED`.

## SM-03 — Advertised NAV delta does not match scoring [Medium]

- **Evidence**: `digesterNavDeltaCents()` (`diversified-enterprises.ts:898-905`) returns `DIGESTER_ANNUAL_REVENUE_CENTS + round(DIGESTER_CAPITAL_CENTS × DIVERSIFIED_RESALE_SHARE) − DIGESTER_CAPITAL_CENTS` = 1,000,000 + 1,200,000 − 2,000,000 = **200,000¢**. It is returned in `buildDigester` data (`:993`) and observed in `engine/observe-views.ts:788,790-796`. Scoring prices structures through `computeDetailedNav`'s structure bucket with haircuts (`scoring.ts:559-560,662,781`) and cash from the ledger; the realized holding-basis delta is not 200,000¢ (the structure is weighted, and the digestate inventory/revenue legs are separate).
- **Impact**: the agent-facing NAV delta overstates and misprices the asset's scoring consequence; a decision based on the advertised delta is not reproducible from `computeNav`.
- **Exact fix**: compute the advertised delta from `computeNav`/`computeDetailedNav` before and after the digester mutation, or label the constant explicitly as a non-scoring advisory figure with the structure haircut disclosed.
- **Positive regression**: the value shown in `get_enterprise_status` equals the measured `computeNav` delta for the same state transition.
- **Negative regression**: the post with no cash (`INSUFFICIENT_FUNDS`) leaves NAV unchanged and shows a zero delta.

## SM-04 — Lien coverage for the digester itself [Low]

- **Evidence**: `powerExportLienBlock` (`diversification.ts:75-88`) enumerates only `power_export` and converted energy-site ids; `byproductSaleGate` (`diversified-enterprises.ts:298-322`) handles digestate/seed lots; no registered sale tool for the digester structure exists, and no tool calls `lienSaleGuard` with the digester id.
- **Impact**: the claim "the power-export asset is governed by the same lien gate" is true for export, but the digester asset is outside that gate. If a future sale path is added for the structure it must be added to the collateral set; today the absence is benign.
- **Exact fix**: when a digester/structure sale outlet is added, call `lienSaleGuard` with the digester id, or include digester ids in `powerExportLienBlock` if the seam semantics require it.
- **Positive regression**: a pledged digester cannot be sold or used to unlock export cash without `release_lien`.
- **Negative regression**: an unpledged digester and a converted energy site still follow their existing settlement paths.

## Now-fixed / resolved

- Feedstock head gate, power precondition, single digester with unique id and one-time capital (`diversified-enterprises.ts:908-996`).
- Flat annual biogas payment, year guard, uniquely id'd digestate lot and inventory value (`diversified-enterprises.ts:999-1089`).
- Digestate cannot be relabelled as a saleable grain lot: `byproductSaleGate` in `market-system.ts:1123-1131`, `markets-specialty.ts:940-949`, `market-channels.ts:345-353`.
- Single nutrient writer (`soil.ts#applyNutrients`) reused by `applyDigestate` (`diversified-enterprises.ts:1173`).
- Both metered-export tools apply the lien gate and ignore caller price/quantity (`diversification.ts:75-88,254-258,323-327`; `power-system.ts:464-549`).

## Non-findings / verified-correct boundaries

`applyDigestate` consumes lot quantity via `consumeInventoryQuantity` and posts `fertilizer`/`inventory`, so the lot's book value moves once and no second credit is issued (`:1144-1168`). `settlePowerExport` refuses with `GRID_DOWN` while keeping the meter intact and refuses replays with `ALREADY_SETTLED` (`power-system.ts:490-521`). Scoring carries structures/inventory in NAV (`scoring.ts:559-560,662,781`).
