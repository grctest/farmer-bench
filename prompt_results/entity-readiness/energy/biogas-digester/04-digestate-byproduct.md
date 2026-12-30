# Stage 4 — Digestate byproduct

Question: do `DIGESTATE_PRODUCT_ID = 'digestate'`, `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10` and `DIGESTATE_VALUE_CENTS_PER_KG = 2` produce a real inventory lot, and does `applyDigestate` move it into soil state once?

## Result

**Partially functional (source-verified).** The lot is real, integer, caller-proof and applies to soil once per field/day; however the application bypasses the shared manure setback/winter gates (F-BG-02) and residual lots become stranded after the digester is retired (F-BG-07).

## Evidence matrix

| Layer | Detail | Exact source | Evidence class |
|---|---|---|---|
| Constants | `DIGESTATE_PRODUCT_ID='digestate'`, 10 kg/head/season, 2¢/kg value, 1¢/kg handling cost | `diversified-enterprises.ts:319-322` | source-verified |
| Lot creation | `digestateKg = max(1, head × 10)`; `valueCents = kg × 2`; lot `{id:'DIGESTATE-<digesterId>-<year>', productId:'digestate', quantity: digestateKg, unit:'kg', valueCents}` | `diversified-enterprises.ts:1513-1515`, `1580-1603` | source-verified |
| Ledger | inventory debit/other_income credit `digestateValueCents`; then cash-out production cost and handling cost to `fertilizer` | `diversified-enterprises.ts:1534-1579` | source-verified |
| Lot idempotency | year is part of the lot id; duplicate settle blocked by `ALREADY_SETTLED`; year rollover yields a new id | `diversified-enterprises.ts:1505-1512`, `1580` | source-verified |
| Registration of apply tool | one entry, order 135, `apply_digestate`, domain `markets`, phase `M/A/E` | `diversification.ts:420-460` | source-verified |
| Schema | generated closed schema; `field_id` is preserved by the description-word rule; **not** in `REQUIRED_TOOL_ARGS`, so an empty call passes validation | `registry.ts:455-500`, `520-640`; `tool-validation.ts:252-327` | source-verified |
| Preconditions | no digester → `PRECONDITION_FAILED` (`enablingTool:'build_digester'`); unknown field → `UNKNOWN_FIELD`; energy site → `FIELD_IS_ENERGY_SITE` | `diversified-enterprises.ts:1827-1838` | source-verified |
| Once-per-field-per-day | same field, same year+day → `ALREADY_APPLIED` with `{fieldId,lastDigestateDay,lastDigestateYearIndex}` | `diversified-enterprises.ts:1839-1858` | source-verified |
| Lot lookup | first `productId==='digestate'` lot with `quantity>0`; none → `NO_DIGESTATE_INPUT`, mapped by the tool layer to registered code `INVENTORY_SHORT` with `engineCode:'NO_DIGESTATE_INPUT'` | `diversified-enterprises.ts:1859-1870`; `diversification.ts:425-455`; `tool-codes.ts:632/914` | source-verified |
| Quantity | `appliedKg = min(lot.quantity, max(1, round(field.acres)))` — integer kilograms | `diversified-enterprises.ts:1871-1875` | source-verified |
| Inventory consumption | `consumeInventoryQuantity` proportionally reduces value; ledger debit `fertilizer` / credit `inventory` for the consumed value | `diversified-enterprises.ts:1875-1903`; `storage-logistics.ts:1036-1076` | source-verified |
| Soil effect | `nitrogenKgHa = max(1, round(appliedKg × 0.075))` via `applyNutrients`; `residueKgHa += round(appliedKg × 0.25)`; stamps `lastDigestateDay`/`lastDigestateYearIndex` | `diversified-enterprises.ts:1904-1913`; `soil.ts:690-699` | source-verified |
| Sale gate | `byproductSaleGate('digestate')` → `NOT_SELLABLE`, reason "digestate is applied to fields rather than sold", `enablingTool:'apply_digestate'`; enforced at settlement guard, spot channels, direct sale, market-system and observe-views | `diversified-enterprises.ts:332-359`; `settlement-guard.ts:87`; `market-channels.ts:509`; `markets-specialty.ts:929`; `market-system.ts:1731`; `observe-views.ts:1712` | source-verified |
| Compliance gates | **no** setback/winter check, no MMP/variance path (contrast `apply_manure` at `registry/manure.ts:560` and `applyFinishedCompost` via `applySoilAmendment`) | `diversified-enterprises.ts:1822-1940`; `manure-application.ts:722`, `119`, `281` | source-verified (defect F-BG-02) |
| Invariants | no dedicated digestate bound; generic inventory/ledger invariants and ledger cash==finance.cash apply | `state/invariants.ts`; `invariants-extra.ts:292-390` | source-verified |

## Notes

- The byproduct is not free: settlement debits cash for both the production basis (2¢/kg = `digestateValueCents`) and the handling cost (1¢/kg), so the applied nitrogen is paid for in cash rather than minted.
- The soil path is real: `applyNutrients` mutates persisted `field.soil` nitrogen and `residueKgHa`, so the application is effective state, not an echo.
- After the digester is retired, any remaining digestate lot is still in inventory and still counted in NAV but cannot be applied (`digesters.length === 0` check) or sold (`NOT_SELLABLE`) — F-BG-07.
- No runtime probe was executed; every claim is source-verified.