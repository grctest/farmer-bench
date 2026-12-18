# Stage 4 — Nutrient hand-off (`applyDigestate` → `applyNutrients`)

**Verdict: partial.** The lot is consumed and its nitrogen is written through the single soil nutrient authority with no caller-supplied value and no same-day double credit. P/K are never applied, the kg/ha rate grows with field acres, and no work-order or setback/winter gate is applied.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|------|-----------------|---------------------|----------------|
| Public tool / action | `apply_digestate`, domain `markets`, action `apply_digestate`, phase `M/A/E`. Args `fieldId`/`field_id` (alias pair in `TOOL_ARG_ALIASES`). Description: "returning nitrogen and organic residue through the soil nutrient path." | `diversification.ts:384-389`; `registry-types.ts:276` | source-verified |
| Schema / registration | One entry, phase `M/A/E`, provider-visible, no hidden availability predicate. Dispatch validates closed schema and normalizes `field_id`↔`fieldId`. | `registry.ts:844-905`, `:1054-1088`; `registry-types.ts:354`; `tool-validation.ts:252` | source-verified |
| Handler | Calls `applyDigestate(state, stringArgAny(input,'fieldId','field_id'), state.clock)`; remaps only `NO_DIGESTATE_INPUT` → `INVENTORY_SHORT` with `engineCode`. | `diversification.ts:390-419` | source-verified |
| Preconditions | Requires a digester (`PRECONDITION_FAILED` + `build_digester`); valid field (`UNKNOWN_FIELD`); refuses an energy site (`FIELD_IS_ENERGY_SITE`); refuses same field/year/day repeat (`ALREADY_APPLIED`); requires an available digestate lot (`NO_DIGESTATE_INPUT` + `settle_biogas_revenue`). | `diversified-enterprises.ts:1556-1594` | source-verified |
| Single writer | `soil: applyNutrients(field.soil, { nitrogenKgHa })` — the same `soil.ts#applyNutrients` used by any amendment; it delegates to `applyNutrientFlux` with empty uptake/loss. **No phosphorus or potassium key is supplied.** | `diversified-enterprises.ts:1632`; `soil.ts:690-699`, `:767` | source-verified |
| No caller-supplied nutrient value | `nitrogenKgHa = max(1, round(appliedKg × 0.075))` derived from state lot quantity; `appliedKg = min(lot.quantity, max(1, round(field.acres)))`; no argument for N/P/K or quantity. | `diversified-enterprises.ts:1595-1598`, `:1628` | source-verified |
| Field-size-dependent rate | Because `appliedKg` is capped by `round(field.acres)`, a larger field consumes more kg, so `nitrogenKgHa` (and residue) rise with acres for the same lot. `max(1, …)` also writes ≥1 kg/ha even for a tiny mass. | `diversified-enterprises.ts:1595-1598`, `:1628`, `:1633` | source-derived arithmetic |
| Residue | `residueKgHa += round(appliedKg × 0.25)`. | `diversified-enterprises.ts:1633` | source-verified |
| Inventory consumption | `consumeInventoryQuantity` pro-rates `valueCents` by `appliedKg/lot.quantity` and removes the lot at zero; value moves fertilizer debit / inventory credit (`consumedValueCents`) — no second cash credit. | `diversified-enterprises.ts:1599-1607`; `storage-logistics.ts:873-917` | source-verified |
| Agronomic / compliance gates | **Bypassed**: no `manureSetbackCheck`, no `manureWinterSpreadAssessment`, no incorporation timing, no `isTrafficable`, no work order and no labour charge — unlike `apply_manure` (`registry/manure.ts#manureToolEntries`). | `diversified-enterprises.ts:1551-1660` vs `registry/manure.ts:77`, `manure-application.ts` | source-verified |
| Scheduler / Night caller | None; application is synchronous. No work order is created (`state.workOrders` untouched). | `diversified-enterprises.ts:1637-1649` | source-verified |
| Persisted state / invariants | Field `lastDigestateDay`, `lastDigestateYearIndex`, `soil` pools, `residueKgHa`; inventory and ledger updated; dispatcher invariant sweep applies. | `diversified-enterprises.ts:1630-1636`; `dispatcher.ts:1618-1638` | source-verified |
| Observation | `get_fields` / `get_soil_report` expose soil pools; `get_enterprise_status` lists digestate lots; no digestate-specific alert or enabling hint beyond the lot's `apply_digestate` sale gate. | `diversification.ts:512-537`; `byproductSaleGate` `:317-324` | source-verified |
| NAV | Soil N affects `environmentalQualityBreakdown.soilQualityCents` through the shared soil pool; inventory lot value leaves the NAV inventory bucket pro-rata on consumption. | `scoring.ts:823`, `:771-779` | source-verified |

## Evidence matrix

| Claim | Verdict | Evidence |
|-------|---------|----------|
| Consumes the lot | Pass | `consumeInventoryQuantity` at `:1603-1607` |
| Applies through same `applyNutrients` writer | Pass (N key only) | `diversified-enterprises.ts:1632`; `soil.ts:690` |
| No second credit / no caller nutrient value | Pass | pro-rata value; `:1628` state-derived |
| Applies N/P/K | **Fail (F-03)** | only `nitrogenKgHa` supplied at `:1632` |
| kg/ha independent of field size | **Fail (F-03)** | `:1595-1598`, `:1628` |
| Work order / setback / winter / incorporation gates | **Fail (F-04)** | no calls in `applyDigestate` |
| Observable / recoverable | Partial | status fields present; no dedicated alert; `ALREADY_APPLIED` is non-destructive |

## Resolved since prior audit

- "The nutrient hand-off uses the single soil writer" is confirmed: `applyDigestate` calls `soil.ts#applyNutrients` directly and does not maintain a second nutrient ledger (`diversified-enterprises.ts:1632`). The historical F-04/F-05 core complaint (N only, field-size-dependent rate) is **still open** in current source; see F-03.
- Historical "no work order or winter/setback gates" (F-06 in the prior report) re-verified open as F-04 here.

## Findings

F-03 (High), F-04 (Medium). See [findings-and-fixes.md](findings-and-fixes.md).
