# Stage 6 - Digestate: does returned digestate change soil nutrient state?

## Intended

`applyDigestate` should return nutrients through the soil path, not a notice.

## Source

`diversified-enterprises.ts#applyDigestate` (`:1513-1622`):

- Requires an installed digester (`PRECONDITION_FAILED`), a real field (`UNKNOWN_FIELD`), refuses an energy-site field, and refuses a second application to the same field on the same day (`ALREADY_APPLIED`, `enablingTool: 'get_fields'`).
- Requires a `digestate` inventory lot (`NO_DIGESTATE_INPUT`, `enablingTool: 'settle_biogas_revenue'`; the tool remaps this to `INVENTORY_SHORT` and keeps `engineCode`).
- `appliedKg = min(lot.quantity, max(1, round(field.acres)))`, consumes inventory via `consumeInventoryQuantity`, posts `fertilizer` debit / `inventory` credit for the consumed value.
- `nitrogenKgHa = max(1, round(appliedKg * 0.075))`; `field.soil = applyNutrients(field.soil, { nitrogenKgHa })`; `residueKgHa += round(appliedKg * 0.25)`; stamps `lastDigestateDay/YearIndex`.

Tool: `apply_digestate` (`diversification.ts:384-420`).

## Assessment

Works: a real soil mutation and inventory consumption, once per field per day. Two limits: only nitrogen is returned (no P/K, while the manure application authority models N/P/K), and the applied mass is capped at one kg per acre per day, so a 100-head digester's 1,000 kg takes many field-days to return. Neither is a break; note only.

Runtime: not re-probed.
