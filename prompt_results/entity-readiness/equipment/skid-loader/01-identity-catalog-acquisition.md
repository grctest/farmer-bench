# Stage 1 — Identity, catalog and acquisition

**Verdict for this stage: fully functional (source-verified).** The catalog row,
parser, validator, operation list, status readout and the three acquisition
quotes exist and are wired. Two economic observations are recorded below.

## Requirement

`skid_loader` / "Skid loader" / loader / T1, `construct` in
`EQUIPMENT_OPERATIONS`, admitted by `validateMachine`, condition and hours
visible in `get_machinery_status`, buy at 3,000,000¢ new, 1,575,000¢ used
(minted condition 58 / 2000 engine hours), lease 67,500¢/month, 0-day lead, and
cash/inventory/NAV posted once.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Catalog row exists once | pass | source-verified | `src/farmbench/catalog/data/equipment.json` (`skid_loader`) | id, name, kind `loader`, tier `T1`, capabilities `["construct"]` |
| Prices / lead / tank | pass | source-verified | same row | `purchase_price_cents` 3000000, `used_price_cents` 1575000, `lease_cents_per_month` 67500, `lead_time_days` 0, `fuel_l_per_hour` 5, `fuel_capacity_l` 70, `ratedLoadT` 1.5 |
| Parser admits row | pass | source-verified | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | unique id; starting-fleet and orphan checks skip self-propelled loader |
| Validator admits row | pass | source-verified | `src/farmbench/catalog/equipment.ts#validateMachine` | only header and tractor-mount rules; loader is self-propelled so passes |
| `construct` operation listed | pass | source-verified | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | `'construct'` present |
| Status exposes condition/hours | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` | `condition`, `engineHours`, `hoursUntilService`, `grounded`, `fuelTankL`, `laidUp`, `configure`, `installedOptions` |
| Buy new | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#buy_machine` | 3,000,000¢, `leadTimeDays 0`, condition 100, `loaderFuelStamp` 70 L |
| Buy used | pass | source-verified | same; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (58), `#USED_MACHINE_ENGINE_HOURS` (2000) | condition 58, engineHours 2000, `lastServiceEngineHours` 2000, lead 0 |
| Lease | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#lease_machine`; `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | 12 months × 67,500¢; first month now, 11 scheduled; leased has no resale value |
| 0-day lead immediately available | pass | source-verified | `src/farmbench/engine/machinery.ts#machineDelivered` | no `availableYearIndex/Day` stamped when lead 0, so delivered true |
| Cash/asset post once | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#buy_machine`; `#equipmentOrderKey` replay marker; `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | equipment debit / cash credit via `applyEffects`; `buyMachine(...,{cashAlreadyPosted:true})`; repeated identical order returns `idempotentReplay` |
| NAV on acquisition | pass | source-verified | `src/farmbench/engine/machinery.ts#realisticResaleValueCents`; `#resaleValueAtCondition` | new NAV = purchase cost; used NAV = appraisal at 58 / 2000 h (see note) |

## End-to-end trace

- **Exposed**: `buy_machine` (order 44), `lease_machine` (order 68),
  `get_machinery_status` (order ≈ 44) all in
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, spread into
  `TOOL_REGISTRY` by `src/farmbench/tools/registry.ts`. Uniqueness is asserted
  at registry construction (`TOOL_BY_NAME`).
- **Reachable**: `buy_machine` requires the catalog (`CATALOG_UNAVAILABLE`
  otherwise), tier qualification (T1 always allowed by
  `machineTierAllowedFor`), no duplicate acquisition
  (`duplicateEquipmentAcquisition`), cash ≥ cost or financing, and no horizon
  overflow. The skid loader's 0-day lead makes `LEAD_TIME_EXCEEDS_HORIZON`
  unreachable.
- **Executed**: handler builds a `MachineState` with `equipmentId`, `condition`,
  `engineHours`, `lastServiceEngineHours`, `winterExposureEligible`,
  `fullConditionValueCents`, `fuelCapacityL: 70`, `fuelTankL: 70`,
  `winterDiesel: false`, then posts one ledger entry and calls `buyMachine`.
  Idempotency is the `equipment_order:<key>:` marker under
  `programsState.applications`.
- **Effective**: acquisition cost is debited to `equipment` and credited to
  `cash`; `recordPurchaseBasis` records tax basis on the machine's id; the
  machine appears in NAV via `scoreFarmRun` (machinery bucket sums
  `resaleValueCents`).
- **Observable**: `get_machinery_status` returns per-machine condition, engine
  hours, service clocks, fuel/cold regime and the full equipment catalog view
  including `capabilities` and `leadTimeDays`.
- **Settled/durable**: the machine record is part of `FarmState.machinery`, is
  validated by `assertStateInvariants`
  (`src/farmbench/engine/state/invariants.ts`), and is scored by
  `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Repeatable**: `duplicateEquipmentAcquisition` blocks a second copy while one
  is owned; after selling, a new purchase is allowed.

## Economic observation (source-derived, not a run result)

`used_price_cents` is 1,575,000¢, but a used machine is minted with
`fullConditionValueCents = 3,000,000` and then appraised at condition 58 with
2000 engine hours: 1,740,000 × (1 − 0.40 wear − 0.10 age) × 0.75 haircut =
**652,500¢**. Buying used therefore drops NAV by ~922,500¢ immediately. This is
consistent with a high-hour appraisal, not a code defect, but an agent that
treats "used" as a cheap shortcut will lose book value.

