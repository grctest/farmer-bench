# 01 — Identity, catalog and acquisition

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Catalog identity | `src/farmbench/catalog/data/equipment.json` row `planter_16row` | `name: "Planter (16-row)"`, `kind: planter`, `tier: T2`, `mount: tractor`, `required_power_hp: 150`, `working_width_m: 12.2`, `acres_per_hour: 9`, `implement_weight_kg: 4500`, `capabilities: ["plant"]`, `crop_scope: []`, `lead_time_days: 21` | source-verified |
| Prices | same row | new `6,500,000`, used `3,412,500`, lease `146,250`/mo | source-verified |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | resolves the single row; enforces unique ids + orphan/coverage; no second `planter_16row` entry anywhere in `src/` | source-verified |
| Operations | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | `plant` is a published operation; the row's capability list is `["plant"]` | source-verified |
| Purchase handler | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` + `src/farmbench/tools/registry/machinery.ts` `buy_machine` | validates equipment id, tier, options, lead, cash; appends machine; posts one `equipment`/`cash` ledger pair | source-verified |
| Used arrival | `src/farmbench/tools/registry/machinery.ts` (`USED_MACHINE_CONDITION`, `USED_MACHINE_ENGINE_HOURS`) | `condition: 58`, `engineHours: 2000`, `lastServiceEngineHours: 2000`, used delivers same tick (`leadTimeDays: 0`) | source-verified |
| Lead time | `equipmentLeadTimeDays` + `machineDelivered` | 21-day lead for new; refused with `LEAD_TIME_EXCEEDS_HORIZON` if arrival falls past day 365; activation waits on `machineDelivered` | source-verified |
| T2 gate | `machineTierAllowedFor` | `TIER_NOT_QUALIFIED` unless the agent is qualified; `enablingTool: manage_workforce`, `action: certify`, `certification: equipment_training` | source-verified |
| Lease | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` + `lease_machine` | `MACHINE_LEASE_MONTHS = 12`; month 1 debited, 11 scheduled `lease_payment`; `leased: true`, `resaleValueCents: 0`; `sell_machine` refuses with `LEASED_MACHINE`; `repossessExpiredLeases` removes it at expiry | source-verified |
| Idempotency | `equipmentOrderKey` + `programsState.applications` replay marker | repeated identical same-day order returns `idempotentReplay: true` with no second debit | source-verified |
| Observation | `get_machinery_status` | publishes equipmentCatalog row incl. working width/speed/ac-h, delivery state, queue position | source-verified |

## Trace

`buy_machine` → `equipmentOrderKey` replay check → duplicate/id guards →
`LEAD_TIME_EXCEEDS_HORIZON` horizon guard → `EQUIPMENT_ACQUISITION_OWNER_HOURS`
(0.25 h) → `applyEffects` posts `equipment` debit / `cash` credit →
`state.machinery.machines` gains the machine. New machines are stamped
`calibrationDays` at purchase (`tools/registry/machinery.ts:1290` via
`deliveredCalibrationDays`), so a **purchased** planter is not calibration-overdue
on day 0. A **leased** planter is not stamped (F-P16-02).

## Findings tied to this stage

- **F-P16-02** (Medium) — `lease_machine` builds the machine without
  `calibrationDays`; `calibrationOverdue` treats a missing stamp as overdue.
- **F-P16-08** (Medium) — for a used planter `fullConditionValueCents` is the new
  list price (`equipment.purchase_price_cents`), so `resaleValueCents` after the
  shared appraisal/haircut is ~1.7 M c versus a 3.41 M c purchase price.

## Verdict rationale

Every prompt-specified catalog value, lead, T2 gate, cash-once debit and
lease-return path is present and live in current source. The two caveats are
recorded findings; neither breaks the acquisition loop itself.
