# Stage 2 — Acquisition and distinctness

**Stage verdict: Fully functional (source-verified).** New, used and lease
acquisition all price from the blade's own row and mint a separate machine
record. No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

`buy_machine` and `lease_machine` support `skid_loader_blade` at 180,000¢ /
90,000¢ / 4,800¢ per month; used mint is condition 58 / 2000 engine hours; a
caller cannot acquire the blade as a free label on the base loader.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| New purchase price | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#buy_machine` reads `equipment.purchase_price_cents` = 180,000 |
| Used purchase price | pass | source-verified | same handler reads `equipment.used_price_cents` = 90,000 |
| Used mint condition / hours | pass | source-verified | same handler uses `USED_MACHINE_CONDITION` (58) and `USED_MACHINE_ENGINE_HOURS` (2000) from `src/farmbench/engine/machinery.ts`; `lastServiceEngineHours` also 2000 |
| Lease price and term | pass | source-verified | `lease_machine` calls `leaseMachineCostCents(4,800, 1)` for month 1 and schedules months 2–12 (`MACHINE_LEASE_MONTHS` = 12) via `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` |
| 0-day lead immediate | pass | source-verified | `equipmentLeadTimeDays` = 0 so no `availableYearIndex/Day` stamp; `machineDelivered` returns true |
| Asset identity caller-proof | pass | source-verified | `nextMachineId(state)`; a caller `machineId` is never accepted and is echoed in `ignoredArgs` |
| No free label on the loader | pass | source-verified | machine `equipmentId` is the catalog id; `configure_machine`/activation resolve attachments through owned fleet records (`resolveFleetBinding` → `UNKNOWN_MACHINE`) |
| Distinct from base loader | pass | source-verified | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` rejects duplicate machine ids; `duplicateEquipmentAcquisition` keys on `equipmentId` (`skid_loader_blade` ≠ `skid_loader`) |
| One owned copy at a time | pass | source-verified | `duplicateEquipmentAcquisition` refuses a second blade with `DUPLICATE_EQUIPMENT` and names `sell_machine` |
| Cash / asset posting once | pass | source-verified | one `applyEffects` `equipment` debit / `cash` credit, then `buyMachine(..., { cashAlreadyPosted: true })`; `recordPurchaseBasis`; replay marker `equipment_order:<key>:` returns `idempotentReplay` |
| Fuel stamp on acquisition | pass | source-verified | `loaderFuelStamp` stamps `fuelCapacityL: 70`, `fuelTankL: 70`, `winterDiesel: false` on buy and lease |
| NAV on acquisition | pass | source-verified | `scoring.ts` machinery bucket sums each machine's `resaleValueCents`; used mint appraises via `realisticResaleValueCents` |
| Leased kit no equity | pass | source-verified | lease record sets `resaleValueCents: 0`; `realisticResaleValueCents` returns 0 for `leased: true` |

## End-to-end trace

- **Exposed** — `buy_machine` (order 44) and `lease_machine` (order 68) in
  `machineryToolEntries`, both phase `M/A/E`, provider-visible. Schemas accept
  `equipment_id`/`equipmentId`, `used`, `financed`, `option_ids`/`options`, and
  (buy only) `recommendationId` via `DEALER_HANDLER_ARG_KEYS`.
- **Reachable** — T1 passes `machineTierAllowedFor`; the 0-day lead cannot trip
  `LEAD_TIME_EXCEEDS_HORIZON`; the blade's crop scope is empty so
  `liftingWindowRefusal` / `latePlantingWindowVerdict` do not apply; cash or
  `financed` dealer credit gates the purchase; a lease needs one month's cash.
- **Executed** — the handler builds a full `MachineState`
  (`equipmentId`, `condition`, `engineHours`, `purchaseCostCents`,
  `fullConditionValueCents`, `resaleValueCents`, fuel stamp) and appends it to
  `machinery.machines` exactly once.
- **Effective** — the owned machine's `equipmentId` drives capability,
  suitability and resale; NAV changes by the purchase cost (new) or the used
  appraisal (used).
- **Observable** — `get_machinery_status` returns the new row, its `machineId`,
  the resale/full-condition/book/sale-quote fields and the catalog row.
- **Settled and durable** — `recordPurchaseBasis` stamps tax basis on the
  machine id; the record survives ticks and phase boundaries inside `FarmState`.
- **Repeatable** — a second purchase is blocked while one is owned; after
  `sell_machine`, `duplicateEquipmentAcquisition` no longer blocks a new one.

## Economic note (source arithmetic, not a run result)

- Used mint: `appraisalResaleCents(180,000 × 0.58 = 104,400; 2,000 h;
  age 2 y; 25% haircut) = 104,400 × (1 − 0.40 − 0.10) × 0.75 = 39,150¢`.
  Paying 90,000¢ for a 39,150¢ asset is an immediate −50,850¢ NAV move.
- New: the direct sale quote at condition 100 is 180,000 × 0.75 = 135,000¢
  (the shared 25% used-market haircut), so an unused flip loses 45,000¢.
- Any return has to come from construct work (see Stage 4/10).

## Notes

- No runtime probe was performed.
