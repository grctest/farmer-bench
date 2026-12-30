# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional** (source-verified).

Catalog identity and quote economics are correct. Acquisition is gated by
`DUPLICATE_EQUIPMENT` while the opening fleet already holds the planter (F-05),
and a leased planter never gets a calibration stamp (F-03).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Exactly one `planter_8row` catalog row | `src/farmbench/catalog/data/equipment.json` (line 86); `catalog/equipment.ts#parseEquipmentCatalog` | source-verified | Pass |
| display name "Planter (8-row)" | `equipment.json` | source-verified | Pass |
| kind `planter`, tier `T1`, mount `tractor` | `equipment.json` | source-verified | Pass |
| `plant` in `EQUIPMENT_OPERATIONS` | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` (line 8) | source-verified | Pass |
| new 1,800,000¢ / used 945,000¢ / lease 40,500¢ | `equipment.json` | source-verified | Pass |
| lead_time_days 0, 75 hp, 6.1 m, 5 ac/h | `equipment.json`; `equipmentLeadTimeDays` | source-verified | Pass |
| used arrives condition 58, 2,000 h | `machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS` | source-verified | Pass |
| starting fleet condition 65, 1,000,000¢ anchor, `engine_hours: null` | `equipment.json` starting_fleet; `scenario.ts` | source-verified | Pass |
| starting-fleet anchor sanity invariant | `scenario.ts` (throws if basis drifts) | source-verified | Pass |
| `buyMachine` debits cash once, records basis | `equipment-acquisition.ts#buyMachine`, `buy_machine` handler | source-verified | Pass |
| 0-day lead immediate availability | `machineDelivered` (`availableYearIndex/Day` absent ⇒ delivered) | source-verified | Pass |
| second unit acquisition | `duplicateEquipmentAcquisition` | source-verified | Blocked by opening fleet (F-05) |
| lease stamps calibration | `lease_machine` (no `kitCalibrationDays`) | source-verified | Gap (F-03) |
| opening planter calibration stamp | `scenario.ts` (none stamped) | source-verified | Overdue day 0 (F-04) |

## Complete trace

- **Public tool / schema:** `buy_machine` (domain `machinery`, action `buy`,
  phase `M/A/E`, `tools/registry/machinery.ts` order 44); args
  `equipmentId`, optional `used`, `financed`, `options`/`optionIds`/`option_ids`,
  `recommendationId` (admitted by `input-schema-fallbacks.ts#fallbackArgKeysFor`).
  `lease_machine` (order ~`lease_machine`, same phase) and
  `get_machinery_status` (read).
- **Registration / availability:** both are in `machineryToolEntries`; filtered
  only by phase and domain `machinery` (default opening has it). No placeholder.
- **Handler:** `buy_machine` looks up the catalog row, enforces
  `machineTierAllowedFor`, used-price availability, `parseAcquisitionOptions`
  (capability gated), lead-time horizon, `latePlantingWindowVerdict`,
  `liftingWindowRefusal`, `recommendationId`, owner-hour budget, optional
  `dealer_financing` loan, cash check, then posts
  `equipment` debit / `cash` credit and calls `buyMachine(..., {cashAlreadyPosted:true})`.
- **Engine mutation:** appends the machine (condition 100 new / 58 used,
  `fullConditionValueCents`, `calibrationDays` from kit/capability, stamped
  `configure.implementWeightKg` + `installedOptions` for options); records
  purchase basis via `recordPurchaseBasis`; stamps order marker for same-day
  idempotent replay; charges 0.25 owner hours; `withCovenantCapex`.
- **Scheduler / Night:** delivery is immediate for `lead_time_days: 0`
  (`machineDelivered` true); no Night gate.
- **Persisted state:** `machinery.machines[]` (machineId, equipmentId,
  condition, engineHours, resaleValueCents, fullConditionValueCents,
  calibrationDays, configure, lease expiry for leases); `ledger`;
  `finance.cashCents` recomputed from ledger.
- **Observation / alert:** `get_machinery_status` publishes `equipmentCatalog`
  (prices, lead, requiredPowerHp, workingWidthM, acresPerHour) and each
  machine's condition, calibration due/overdue rows, resale, options,
  `delivered`, queue position. Acquisition returns `delivered`, `queuePosition`,
  `optionsApplied`, `ignoredArgs`.
- **Ledger / NAV:** one `equipment` debit + `cash` credit; NAV counts
  `machine.resaleValueCents` (`scoring.ts#collectRawSums`); starting anchor
  1,000,000 is the condition-adjusted resale and the full-condition basis is
  1,538,462.
- **Invariants:** `assertStateInvariants` runs on post-invoke dispatcher state.

## Findings touching this stage

- F-03 lease calibration stamp missing.
- F-04 opening planter has no calibration stamp (overdue from day 0).
- F-05 `DUPLICATE_EQUIPMENT` blocks buying/leasing a second unit while the
  opening fleet planter is owned.
