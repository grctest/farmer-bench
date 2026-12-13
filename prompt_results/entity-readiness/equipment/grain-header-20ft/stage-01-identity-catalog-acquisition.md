# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional** (source-verified; one valuation finding GH-04).

## Claim under test

`grain_header_20ft` loads as one unambiguous catalog row: display name "Grain header (20 ft)", kind `header`, mount `combine`, 6.1 m working width, 8 kph working speed, crop scope soybean/winter_wheat/oats/barley/canola/dry_bean, and three distinct price fields (new 2,800,000c, used/replacement 1,470,000c, lease 63,000c/month) with a 7-day lead. The opening fleet record persists condition 60 and resale 800,000c. Acquisition debits cash once, adds a uniquely identified machine, and cannot bypass the lead time.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` 776-810: id `grain_header_20ft`, name `Grain header (20 ft)`, kind `header`, mount `combine`, `working_width_m: 6.1`, `working_speed_kph: 8`, `purchase_price_cents: 2800000`, `used_price_cents: 1470000`, `lease_cents_per_month: 63000`, `lead_time_days: 7`, `crop_scope: [soybean, winter_wheat, oats, barley, canola, dry_bean]` | source-verified |
| Distinct price fields | `src/farmbench/catalog/equipment.ts#MachineSchema` declares `purchase_price_cents`, `used_price_cents`, `lease_cents_per_month` as separate fields; `#parseEquipmentCatalog` (191) validates them | source-verified |
| Opening fleet | `equipment.json` 1027-1032: `{machine_id: grain_header_20ft, condition: 60, engine_hours: null, resale_value_cents: 800000}`; `src/farmbench/engine/scenario.ts` 590-628 builds the `MachineState` with `equipmentId`, condition, resale and full-condition basis `800000*100/60 = 1,333,333` | source-verified |
| Buy path | `src/farmbench/tools/registry/machinery.ts` `buy_machine` (order 44): catalog lookup, `TIER_NOT_QUALIFIED`, used immediacy (`leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`), `LEAD_TIME_EXCEEDS_HORIZON`, `DUPLICATE_MACHINE`/`DUPLICATE_EQUIPMENT`, idempotent replay by `equipmentOrderKey`, `nextMachineId` allocation (caller id ignored) | source-verified |
| Lead | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (705-722) returns the catalog 7; `#machineDelivered` (747-755) gates binding until the arrival ordinal; `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` emits `MACHINE_DELIVERED` once | source-verified |
| Lease path | `lease_machine` (order 68) prices `leaseMachineCostCents(monthly, 12)`, stamps `leased: true`, condition 100, resale 0, expiry and 11 scheduled payments; same 7-day lead and horizon guard | source-verified |
| Sale/NAV basis | `sell_machine` (order 45) uses `machineSaleQuoteCents` -> `realisticResaleValueCents`; NAV sums `machine.resaleValueCents` in `src/farmbench/engine/scoring.ts` 814 | source-verified |

## Notes

- The three figures are genuinely distinct catalog fields, not aliases; no handler treats the used price as the new price.
- A second purchase of this header is allowed because `duplicateEquipmentAcquisition` exempts equipment present in the starting fleet (`machinery.ts` 606-618). It is still fully priced and still observes the 7-day lead, so it is not a mint or a lead-time bypass.
- Caller-supplied `machineId` is disclosed in `ignoredArgs`, never used as identity.
- Finding GH-04: the persisted opening NAV anchor (800,000c) is 25% above the immediate sale quote (600,000c) because the opening fleet bypasses `withRecomputedResale`. See [stage-10](stage-10-resale-auction-nav.md).
