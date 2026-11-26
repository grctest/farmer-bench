# Stage 04 — Digestate byproduct — biogas digester

Gate classification: **Partial (lot and soil mutation pass; guard codes fail as harness faults)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: product id `digestate`, 10 kg/head/season, 2¢/kg | `diversified-enterprises.ts#DIGESTATE_PRODUCT_ID:277`, `#DIGESTATE_KG_PER_HEAD_PER_SEASON:278`, `#DIGESTATE_VALUE_CENTS_PER_KG:279` |
| source-verified: lot minted at settlement with integer kg/value | `diversified-enterprises.ts:1024-1046` |
| source-verified: `applyDigestate` consumes lot and routes N/residue into soil | `diversified-enterprises.ts:1097-1172`, `soil.ts#applyNutrients` |
| source-verified: once per field per day; refuses energy fields | `diversified-enterprises.ts:1079-1096` |
| source-verified: `byproductSaleGate` flags digestate NOT_SELLABLE | `diversified-enterprises.ts:289-312`, caller `market-channels.ts:297` (F-12) |
| source-verified: unregistered guard codes → `HARNESS_ERROR` | `applyDigestate:1101-1107`, `tool-codes.ts` grep 0, `dispatcher.ts:1430-1440` (F-05) |

## Full implementation trace

Public tool/actions: `apply_digestate` (markets, M/A/E, order 135), `settle_biogas_revenue` (lot creation), `manage_market_channels` (sale gate).
Schema/registration: one entry per tool; `apply_digestate` has no required arguments in its closed fallback schema, so a caller cannot forge kg (handler ignores such keys); no placeholders.
Availability: exposed in M/A/E regardless of lot; rejection data names the enabling tool. `lien` does not apply to the lot because it is not sold.
Handler → engine mutation: handler forwards `fieldId`/`field_id` and clock; engine finds a digester, rejects unknown/energy/already-applied fields, finds a positive digestate lot, computes `appliedKg = min(lot.quantity, max(1, round(field.acres)))`, consumes via `consumeInventoryQuantity`, posts inventory→fertilizer for the consumed value, and writes `soil = applyNutrients(soil, {nitrogenKgHa: max(1, round(appliedKg × 0.075))})` plus residue and `lastDigestateDay/YearIndex`.
Engine mutation: lot quantity decreases by an integer; no cash movement; field soil N increases once per field-day.
Scheduler/Night: no Night consumer of digestate; soil N is read by agronomy in later ticks.
Observation/alert: status does not show the lot quantity/value (F-09); failed application returns unregistered codes (F-05) and no lot is consumed on failure.
Ledger/NAV/settlement: balanced `fertilizer`/`inventory` posting; lot value leaves inventory and enters a fertilizer expense bucket, so NAV shifts from inventory to expense once.
Invariants: inventory safe-integer quantities enforced by hub; digester/lot seam unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The byproduct is a real, integer, caller-proof lot with a single soil application path. Two rejection codes are unregistered and therefore surface as harness faults rather than domain refusals (F-05), and the sale gate is only wired into one outlet (F-12).
