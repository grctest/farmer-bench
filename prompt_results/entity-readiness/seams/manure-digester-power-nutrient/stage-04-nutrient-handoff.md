# Stage 4 - Nutrient hand-off

`apply_digestate` consumes the lot and applies nutrients through the shared
`applyNutrients` writer with no caller-supplied nutrient value - but it credits
nitrogen only, and the kg/ha rate grows with field size.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `apply_digestate` (markets, `M/A/E`, order 135) | source-verified `diversification.ts:382-421` |
| Schema | `["action","fieldId","field_id"]`; handler reads both aliases | source-verified `input-schema-fallbacks.json`, `diversification.ts:393-397` |
| Required alternative | none declared: `fieldId` is not a required arg, an empty call reaches the engine | source-verified `registry.ts:446-518` (`REQUIRED_TOOL_ARGS` has no `apply_digestate`), `diversification.ts:393-397` |
| Handler | `applyDigestate(state, fieldId, clock)` | source-verified `diversification.ts:393-397` |
| Engine | `applyDigestate` | source-verified `diversified-enterprises.ts:1513-1625` |
| Prerequisites | digester exists, field exists, field is not an energy site | source-verified `diversified-enterprises.ts:1519-1530` |
| Same-day guard | `ALREADY_APPLIED` with `enablingTool: get_fields` | source-verified `diversified-enterprises.ts:1531-1545` |
| Lot source | first positive digestate lot | source-verified `diversified-enterprises.ts:1546-1555` |
| Applied mass | `min(lot.quantity, max(1, round(field.acres)))` - one kg per acre | source-verified `diversified-enterprises.ts:1557-1560` |
| Consumed value | `lot.valueCents * appliedKg / lot.quantity` | source-verified `diversified-enterprises.ts:1561-1564`, `:1565-1569` |
| Nutrient writer | `applyNutrients(field.soil, { nitrogenKgHa })` | source-verified `diversified-enterprises.ts:1594`, `src/farmbench/engine/soil.ts:683-692` |
| Nitrogen rate | `max(1, round(appliedKg * 0.075))` labelled kg/ha; no acre->hectare conversion | source-verified `diversified-enterprises.ts:1590` |
| P / K | never credited | source-verified `diversified-enterprises.ts:1594` (only `nitrogenKgHa`); writer accepts all three, `soil.ts:55-59` |
| Residue | `+ round(appliedKg * 0.25)` kg/ha, same area coupling | source-verified `diversified-enterprises.ts:1595` |
| Caller nutrient input | none - schema has no nutrient keys and the handler reads only the field id | source-verified `diversification.ts:393-397` |
| Ledger | fertilizer debit / inventory credit at consumed value | source-verified `diversified-enterprises.ts:1570-1589` |
| Labour / work order | none: no operator, machine, capacity or wage posting | source-verified `diversified-enterprises.ts:1513-1625`, `diversification.ts:382-421` |
| Manure comparison | per-acre nutrient rates converted to kg/ha, N/P/K passed together | source-verified `src/farmbench/engine/manure-application.ts:500-546` |

## Trace

`apply_digestate` -> `applyDigestate` (`:1513`). Guards run first, the lot is
consumed with `consumeInventoryQuantity` (`:1565-1569`), the consumed value
moves from inventory to fertilizer expense (`:1570-1589`), and the field soil
is updated through `applyNutrients` (`:1594`) plus residue (`:1595`). No second
nutrient credit exists: the N amount is a fixed formula, not read from the lot.
No scheduler or Night system calls it.

## Gates

- Exposed: **pass** - one entry; aliases admitted. Minor: no required-argument clause.
- Reachable: **pass** - needs a digester and an unconsumed lot; the engine's
  `NO_DIGESTATE_INPUT` is mapped to the registered `INVENTORY_SHORT` code
  (`diversification.ts:409-416`).
- Executed: **pass** - real single-writer mutation.
- Effective: **fail** (F2):
  - Only nitrogen is credited; phosphorus and potassium are dropped although
    the manure path credits N/P/K (`manure-application.ts:500-546`).
  - `appliedKg` tracks acres and the result is labelled kg/ha, so the per-hectare
    rate scales linearly with field size: 40 ac -> 3 kg/ha, 160 ac -> 12 kg/ha,
    1000 ac -> 75 kg/ha. Acres are never converted to hectares.
  - The residue credit has the same area coupling.
- Observable: **partial** - the same-day rejection names `get_fields`; the
  handed-off nutrient amount is not disclosed by any status tool.
- Recoverable: **pass** - refusals return the untouched state.
- Repeatable: **pass** - the lot is consumed; leftover mass can be applied on
  later days or to other fields.

## Economic note (source-verified arithmetic)

Nitrogen fertilizer prices at 55c/lb (`catalog/data/products/fertilizer.json`) =
about 121c/kg. At 160 acres the application credits 12 kg/ha over 64.75 ha,
about 777 kg N-equivalent, from 160 kg of digestate worth at most 320c. The
over-credit grows with field size because the rate is not area-normalised,
which makes this an economically exploitable defect, not only a modelling
inaccuracy. The 3,000c lot value is never capitalised in NAV after application
(the soil nutrient pool is not a NAV bucket), so applying digestate always
lowers book NAV by the consumed lot value while raising soil fertility.
