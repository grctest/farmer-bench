# Stage 4 — Digestate byproduct

## Stage question

Do `DIGESTATE_PRODUCT_ID = 'digestate'`, 10 kg/head/season at 2¢/kg produce a real inventory lot, and does `applyDigestate` move it into soil state once?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `apply_digestate` registered once (order 135); digestate constants exported. |
| Reachable | Pass | source-verified | Requires a digester and a digestate lot; otherwise specific enabling tools. |
| Executed | Pass | source-verified | Inventory consumption + nutrient application. |
| Effective | Pass | source-verified | Soil nitrogen and residue increase; inventory decreases. |
| Observable | Pass | source-verified | Returns field, lot, kg, consumed value, N rate, stamps. |
| Settled & durable | Pass | source-verified | Field stamps `lastDigestateDay`/`lastDigestateYearIndex`. |
| Repeatable | Pass | source-verified | Same field/day rejected `ALREADY_APPLIED`; next day allowed. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Product id, rate, value | `#DIGESTATE_PRODUCT_ID` 291, `#DIGESTATE_KG_PER_HEAD_PER_SEASON` 292, `#DIGESTATE_VALUE_CENTS_PER_KG` 293 | source-verified | Exact values. |
| Handling cost | `#DIGESTATE_HANDLING_COST_CENTS_PER_KG` 294 | source-verified | 1¢/kg. |
| Lot created at settlement | 1177-1201 | source-verified | `quantity: digestateKg`, `unit: 'kg'`, `valueCents`. |
| Not sellable, points to application | `#byproductSaleGate` 318-325 | source-verified | `NOT_SELLABLE`, `enablingTool: apply_digestate`. |
| Sale gate enforced on outlets | `market-system.ts`:1414, `market-channels.ts`:422, `markets-specialty.ts`:912 | source-verified | Confirmed callers. |
| Application requires digester | `#applyDigestate` 1224-1230 | source-verified | `PRECONDITION_FAILED`, `build_digester`. |
| Energy field refused | 1234-1236 | source-verified | `FIELD_IS_ENERGY_SITE`. |
| Once per field per day | 1237-1251 | source-verified | `ALREADY_APPLIED` with stamps and `get_fields`. |
| Lot required | 1252-1262 | source-verified | `NO_DIGESTATE_INPUT` → tool maps to `INVENTORY_SHORT` with `engineCode`. |
| Consumption is one pathway | 1263-1275 | source-verified | `consumeInventoryQuantity`. |
| Nutrients applied | 1296-1304 | source-verified | `applyNutrients` + residue. |

## Trace

Settlement → inventory lot → `apply_digestate` → handler → `applyDigestate` → digester check → field check → per-day guard → first positive lot → applied kg = `min(lot.quantity, max(1, round(acres)))` → `consumeInventoryQuantity` → inventory ledger (fertilizer / inventory) → `applyNutrients` → field stamps.

## Source-verified specifics and gaps

- The lot is real, integer-valued and caller-proof; the sale gate is enforced on all three owned outlets (source-verified).
- Application consumes at most one acre-kg per acre of the field per day; a large lot takes many days to apply, which is intended by the per-day guard.
- No defect found in this stage.
