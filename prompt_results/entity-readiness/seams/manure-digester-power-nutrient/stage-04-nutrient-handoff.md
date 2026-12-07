# Stage 4 — Nutrient hand-off

`apply_digestate` consumes the lot and applies its nutrients through the same
`applyNutrients` writer as any other amendment, with no second credit and no
caller-supplied nutrient value.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `apply_digestate` (markets, `M/A/E`) | source-verified `diversification.ts:385` |
| Schema | `["action","fieldId","field_id"]`; handler reads both aliases | source-verified `input-schema-fallbacks.json`, `diversification.ts:395` |
| Handler | `applyDigestate(state, fieldId, clock)` | source-verified `diversification.ts:393-397` |
| Engine | `applyDigestate` | source-verified `diversified-enterprises.ts:1219` |
| Prereqs | digester exists, field exists, not an energy site | source-verified `:1224-1236` |
| Same-day guard | `ALREADY_APPLIED` | source-verified `:1237-1251` |
| Lot consume | first positive digestate lot | source-verified `:1252-1275` |
| Nutrient writer | `applyNutrients(field.soil, { nitrogenKgHa })` | source-verified `:1300`, `src/farmbench/engine/soil.ts:683-692` |
| Nitrogen amount | `max(1, round(appliedKg * 0.075))`, **not** divided by acres | source-verified `diversified-enterprises.ts:1296` |
| Applied quantity | `min(lot.quantity, max(1, round(acres)))` | source-verified `:1263-1266` |
| Ledger | fertilizer debit / inventory credit at consumed value | source-verified `:1276-1295` |
| Caller nutrient input | none — handler ignores any nutrient arg | source-verified `diversification.ts:391-397` |

## Trace

`apply_digestate` → `applyDigestate` (`:1219`). Guards run, the lot is consumed
with `consumeInventoryQuantity` (`:1271`), the consumed value moves from
inventory to fertilizer expense (`:1276-1295`), and the field's soil is updated
through the shared `applyNutrients` writer (`:1300`) plus residue (`:1301`).
There is no second nutrient credit: the lot's `valueCents` is an accounting
value, and the N amount is a fixed formula, not read from the lot.

## Gates

- Exposed: **pass**.
- Reachable: **pass** (needs a digester and an unconsumed lot; `NO_DIGESTATE_INPUT` is mapped to the registered `INVENTORY_SHORT` code, `diversification.ts:409-416`).
- Executed: **pass** (real single-writer mutation).
- Effective: **partial / fail** see F2:
  - Only nitrogen is credited; phosphorus and potassium are dropped even though
    the prompt and manure path credit N/P/K (`manure-application.ts:530-536`).
  - `nitrogenKgHa = round(appliedKg * 0.075)` is a *concentration* that grows
    with field acres (appliedKg ≈ acres), so a larger field receives a higher
    kg/ha N rate from the same one-kg-per-acre dose. It is not area-normalised.
- Observable: **partial** (`get_fields` enabling tool on the same-day rejection; no disclosure of N actually delivered).
- Repeatable: **pass** (lot is consumed; a second day can apply the remainder).
- Labour: **gap** (F3) — no work order, operator or labour is booked, so the
  application is free compared with other field operations.
