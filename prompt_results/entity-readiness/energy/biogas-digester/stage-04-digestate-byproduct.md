# Stage 4 - Digestate byproduct

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the digestate constants produce a real, integer, caller-proof inventory lot that `applyDigestate` moves into soil state exactly once, under the same gates as other manure products?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `apply_digestate` (`markets`, `M/A/E`), order 135 (`diversification.ts:381`). |
| Handler | `:390-419`: calls the engine, maps `NO_DIGESTATE_INPUT` to registered `INVENTORY_SHORT` and keeps the engine code in data. |
| Engine | `applyDigestate` (`diversified-enterprises.ts:1513-1622`). |
| Prerequisite | No digester -> `PRECONDITION_FAILED`, `enablingTool: build_digester` (`:1518-1524`). |
| Guards | Unknown field -> `UNKNOWN_FIELD` (`:1525-1527`); energy field -> `FIELD_IS_ENERGY_SITE` (`:1528-1530`); same field/day replay -> `ALREADY_APPLIED` with `enablingTool: get_fields` (`:1531-1545`); no lot -> `NO_DIGESTATE_INPUT` with `enablingTool: settle_biogas_revenue` (`:1546-1556`). |
| Mutation | `appliedKg = min(lot.quantity, max(1, round(field.acres)))`; proportional value consumed; `consumeInventoryQuantity`; ledger `fertilizer`/`inventory`; `applyNutrients(soil, { nitrogenKgHa: max(1, round(appliedKg x 0.075)) })`; residue `+round(kg x 0.25)`; stamps `lastDigestateDay/YearIndex` (`:1557-1598`). |
| Sale gate | `byproductSaleGate('digestate')` refuses sale with `enablingTool: apply_digestate` (`:304-327`), applied at owned sale paths. |
| Persisted state | Digestate inventory lot, field soil N, residue, last-application stamp. |
| Invariants | Field soil asserted by `assertSoilState`; inventory quantity consumed through the canonical helper. |
| Observation | `digesterStatus.digestateLots[]` (lot id, quantity kg, value cents); `enablingTool: apply_digestate` from the byproduct gate. |
| Ledger / NAV | Inventory asset consumed; fertilizer expense debited; no cash movement on application. |
| Exact symbols | `applyDigestate`, `DIGESTATE_PRODUCT_ID`, `DIGESTATE_KG_PER_HEAD_PER_SEASON`, `DIGESTATE_VALUE_CENTS_PER_KG`, `byproductSaleGate`. |

## Trace

1. The lot is minted by the annual settlement with integer kg and value.
2. Application consumes a bounded quantity from the lot, posts the inventory write-off, and updates field soil/residue with a date stamp.
3. A repeat on the same field/day is refused; the field is not an energy site; a consumed lot cannot be sold.

## What holds

- Real inventory lot, integer quantities, canonical consumption.
- Caller cannot forge nutrient values: N is derived from applied kg.
- Digestate cannot be sold through an owned sale path.

## Gaps

- **No manure gates** (EN-BG-03): `applyNutrients` is called directly. `manureSetbackCheck`, `manureWinterSpreadAssessment` and an application window are not consulted, while `applyFinishedCompost` (also manure-derived) runs `applySoilAmendment` and both manure gates (`manure-storage.ts:1005-1064`). A digestate application near water or in a winter ban is accepted with no flag.
- The lot is not tied to a facility's stored volume: digestate is minted into generic inventory while the digester's physical output is only that lot - mass bookkeeping is by lot, not by facility (acceptable for a flat-revenue design, but noted).
- `find` consumes only the first positive lot, so older lots can linger (minor, not ranked separately).

## Finding links

EN-BG-03 (Medium).
