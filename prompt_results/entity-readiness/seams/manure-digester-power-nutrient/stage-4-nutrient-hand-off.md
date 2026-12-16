# Stage 4: Nutrient hand-off

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `apply_digestate` (markets, `M/A/E`) | `diversification.ts:381-419` |
| Reachable | Digester present, field exists, not an energy site, not already applied today | `diversified-enterprises.ts:1499-1526` |
| Executed | Consumes the lot through `consumeInventoryQuantity` and writes the field soil | `:1546-1579` |
| Effective | Uses the shared `applyNutrients` writer, nitrogen only | `:1571-1576`; `src/farmbench/engine/soil.ts#applyNutrients` |
| Observable | Returns applied kg, consumed value and N kg/ha | `:1593-1601` |
| Settled | Ledger moves only inventory value to `fertilizer`, not cash | `:1551-1570` |
| Repeatable | Once per field per day | `:1512-1526` |

## Trace and notes

- Positive: nutrients go through `applyNutrients`, and the caller cannot supply nutrient values.
- **F-04 (High):** only nitrogen is credited (`applyNutrients(field.soil, { nitrogenKgHa })`, `:1575`), even though the program's payoff is a full N/P/K digestate; the phosphorous/potassium in the lot's value is never applied.
- **F-05 (Medium):** `appliedKg = min(lot.quantity, max(1, round(field.acres)))` and `nitrogenKgHa = max(1, round(appliedKg × 0.075))` (`:1538-1541`, `:1571`), so N per hectare grows with field size instead of being a per-kg rate. A large field gets more N from the same digestate chemistry.
- No work order, setback, winter-ban or incorporation gate is applied, unlike manure application (`lat.md/environmental-systems.md#Manure application`).

Findings: F-04, F-05, F-06.
