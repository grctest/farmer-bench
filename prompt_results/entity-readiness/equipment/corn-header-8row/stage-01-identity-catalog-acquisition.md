# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional** (source-verified; valuation finding GH-04).

## Claim under test

`corn_header_8row` is one unambiguous catalog row named "Corn header (8-row)", a combine-mounted 6.1 m header scoped to corn, corn_early, sorghum and sunflower, with 2,200,000c new / 1,155,000c used / 49,500c monthly lease as distinct fields, a 7-day lead, opening condition 60 and 700,000c resale. `corn_early` must not widen cover to small grains. Acquisition debits cash once and adds a uniquely identified header.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` 810-835: kind `header`, mount `combine`, width 6.1, speed 8, `purchase_price_cents 2200000`, `used_price_cents 1155000`, `lease_cents_per_month 49500`, `lead_time_days 7`, `crop_scope [corn, corn_early, sorghum, sunflower]` | source-verified |
| Distinct price fields | `src/farmbench/catalog/equipment.ts#MachineSchema` (three separate fields); `#parseEquipmentCatalog` (191) | source-verified |
| Opening fleet | `equipment.json` 1033-1037: condition 60, engine_hours null, resale 700000; `src/farmbench/engine/scenario.ts` 590-628 persists resale and derives full condition `700000*100/60 = 1,166,667` | source-verified |
| Buy path | `buy_machine` (`src/farmbench/tools/registry/machinery.ts`, order 44): used immediacy, `LEAD_TIME_EXCEEDS_HORIZON`, `DUPLICATE_*`, idempotent replay key, `nextMachineId` (caller id ignored) | source-verified |
| Lead | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` 705-722 (returns catalog 7); `#machineDelivered` 747-755; `MACHINE_DELIVERED` notice | source-verified |
| Lease | `lease_machine` (order 68): condition 100, resale 0, leased flag, expiry, 11 payments, same 7-day lead/horizon guard | source-verified |
| corn_early scope | `#headerCoversCrop` (`machinery.ts` 1020-1026) is a literal list check: corn_early is covered because the catalog lists it; soybean is not. `marketCrop` aliasing is used for pricing/lot profiles, not to widen `crop_scope`. | source-verified |
| Sale/NAV basis | `sell_machine` -> `machineSaleQuoteCents`; NAV in `src/farmbench/engine/scoring.ts` 814 | source-verified |

## Notes

- The three figures are separate catalog fields; no handler substitutes one for another.
- A second purchase is permitted because the item is in the starting fleet (`duplicateEquipmentAcquisition`, machinery.ts 606-618); it is fully priced and lead-timed, so it is not a mint.
- GH-04: opening NAV 700,000c vs immediate sale quote 525,000c (`700000 * 0.75`). See [stage-10](stage-10-resale-auction-nav.md).
