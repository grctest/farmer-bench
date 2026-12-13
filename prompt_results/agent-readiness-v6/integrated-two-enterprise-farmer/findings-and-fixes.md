# Findings and fixes - integrated two-enterprise farmer

Counts: **Medium 1, Low 2**. No Critical or High established in source.

---

## F19-02 (Medium, preserved) - Forage budget alert is a static projection

**Evidence class:** source-verified.

`forageBudgetClosure` (`src/farmbench/engine/forage.ts:1523-1592`) computes
winter stored-forage demand from `winterStoredForageDemand`
(`:1486-1509`), which uses `dailyWinterStoredForageRationKgPerHead`
(`src/farmbench/engine/livestock-nutrition.ts:45-59`) - a fixed mid-winter
day, range housing and -2 °C - multiplied by head. It does not read the herd's
persisted ration (`feedLot.components`), reserve (`feedReserveKg`) or pasture
intake, and `forageAlerts` (`forage.ts:1595-1650`) raises one generic
"below the winter feed budget" alert from it. The budget is therefore a
what-if for a representative winter, not a read of what these herds will eat.

**Fix:** derive the demand from the herd's persisted ration and remaining
reserve (or from `winterRationForHousing` with the actual clock day, housing
and forecast temperature), and publish the basis fields used. Keep the
head-day comparison but label it `advisory-projection`.

**Positive regression:** a herd fed a hay-only ration with a large reserve
does not trigger the emergency-feed alert; a herd with no reserve does.
**Negative regression:** `set_forage_budget` still refuses an unsafe
emergency feed quantity or ledger value.

---

## IG-01 (Low) - Forage alerts omit enablingTool and basis markers

**Evidence class:** source-verified.

`forageAlerts` returns `{id, kind, message, severity}` only
(`src/farmbench/engine/forage.ts:1595-1650`), while the alert contract used by
neighbouring owners includes `enablingTool` (e.g.
`src/farmbench/engine/perennial-blocks.ts:1649-1661`) and advisory producers
mark `basis`/`settlementInput` (e.g. `observe-alerts.ts:1033-1064`). A
bale-combustion or budget alert therefore tells the agent what is wrong but
not which tool to call.

**Fix:** add `enablingTool` (`manage_forage`, `sell_forage`,
`set_forage_budget` or `buy_input`) and `basis: 'advisory-projection'`,
`settlementInput: false` to each alert.

**Positive regression:** every `forageAlerts` entry carries a registered tool name.
**Negative regression:** the alerts stay non-mutating and are still merged into observation.

---

## IG-02 (Low) - Manure application has no labour or machinery cost

**Evidence class:** source-verified.

`apply_manure` (`src/farmbench/tools/registry/manure.ts:216-800`) applies
nutrients, sets organic matter, draws the herd pool and storage, and enforces
setbacks/winter/MMP gates - but posts no labour, machinery or cash cost. Its
own description says "application labor, machinery, and cost are not
modeled" (`manure.ts:851-856`). The nutrient return is therefore free, which
favours the cattle+crop loop economically.

**Fix:** price the application from persisted equipment and labour (spreader
machine hours, fuel, and operator hours at the catalog wage) as a balanced
ledger entry, consistent with other field operations.

**Positive regression:** applying manure posts a nonzero fuel/labour cost and the field still receives the calculated nutrients.
**Negative regression:** an unsafe winter application is still recorded with reduced efficacy and a violation, and a caller cannot zero the cost.

---

## Re-verified resolved

- **F19-01 (pollination settlement)** - current owner consumes the effect:
  `canonicalPollinationFactor` (`engine/agronomy-field-weather.ts:8-30`) is
  called in the flowering-stage stand advance with on-farm plus rented hives
  (`engine/agronomy.ts:1369-1379`; `engine/bees.ts#effectiveHives`,
  `#rentedHivesForField`, `#pollinationFactor`), and the realized factor is
  persisted in `qualityHistory.pollinationFactor` (`engine/phenology.ts:690-730`)
  and published in observations (`observe-alerts.ts:3595-3615`).

## Verified strengths

- Both domains coexist in one state and advance in one canonical system set.
- One scheduler, one labour pool and one machinery fleet serve both enterprises.
- Manure returns through one nutrient ledger with unit validation and compliance gates.
- Forage lots are real inventory with one feed path.
- Sales are lot-scoped, gate-consistent and caller-price-resistant.
- Combined NAV includes both enterprises once.
