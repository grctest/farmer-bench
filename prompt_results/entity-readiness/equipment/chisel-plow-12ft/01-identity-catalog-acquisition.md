# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

Audit scenario record: seed `chisel-12ft-audit-2026`, ruleset `realism_v1`,
difficulty `standard`, observability `full`, canonical opening scenario
(`buildStartingState`, default 40-acre field `200 m × 809 m`), horizon 365 days
(1460 ticks). No fixed-seed dispatcher probe was executed, so no runtime
success is claimed.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| One catalog entry | `src/farmbench/catalog/data/equipment.json:304-330`, `parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts:191`) | Exactly one `chisel_plow_12ft`: `tillage`, `T1`, `mount: tractor`, `capabilities: ["till"]` | source-verified |
| Price / lease / lead | same row; `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:8`) includes `till` | 1,400,000¢ new, 735,000¢ used, 31,500¢/month lease, 0-day lead | source-verified |
| Draft spec | same row | `required_power_hp: 150`, `working_width_m: 3.7`, `working_speed_kph: null`, `acres_per_hour: null`, `fuel_l_per_hour: null`, `fuel_capacity_l: null` | source-verified |
| Starting fleet | `equipment.json:1051`, `engine/scenario.ts:569-612` | `condition: 60`, `engineHours: null`, `resale_value_cents: 600,000` anchor → recomputed via `withRecomputedResale` to 450,000¢ NAV basis | source-verified |
| Used purchase basis | `tools/registry/machinery.ts:1211-1236`; `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (`engine/machinery.ts`) | used arrival sets condition 58 / 2,000 h; `fullConditionValueCents` = new price 1,400,000¢ | source-verified |
| Acquisition cash once | `buyMachine` (`engine/equipment-acquisition.ts`) + `buy_machine` handler (`tools/registry/machinery.ts:966-1230`) | one `postLedgerEntry` leg through `applyEffects`, `recordPurchaseBasis`; duplicate same-day keys replay idempotently | source-verified |
| Immediate availability | `equipmentLeadTimeDays` (0) → `availableDay` same day; `machineDelivered` | 0-day lead → available on the acquisition tick | source-verified |
| Duplicate acquisition | `duplicateEquipmentAcquisition` (`tools/registry/machinery.ts:600`, used at 1006 and 1880) | second provider-visible buy/lease of `chisel_plow_12ft` returns `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine` | source-verified |
| Acceptance coverage | `tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts` | 31 named entity tests cover this and later stages | committed-artifact |

## End-to-end trace

1. **Exposed** — `buy_machine` and `lease_machine` are registry entries in
   `machineryToolEntries` (`tools/registry/machinery.ts:641`), domain
   `machinery`, phase `M/A/E`, filtered by `providerVisibleTools` /
   `availableToolsForState`. The `chisel_plow_12ft` catalog row is projected by
   `get_machinery_status.equipmentCatalog` with `purchasePriceCents`,
   `usedPriceCents`, `leaseCentsPerMonth`, `leadTimeDays`, `powerRequirementHp`
   150 and `workingWidthM` 3.7.
2. **Reachable** — the opening fleet already contains the plow
   (`equipment.json:1051`), so no acquisition is needed to begin. Starting cash
   covers the 1,400,000¢ new price at `standard` difficulty; `machineTierAllowedFor`
   passes because the chisel is T1. A used buy is 735,000¢ with condition 58.
3. **Executed** — `buy_machine` resolves the catalog row, ignores a caller
   `machineId` (echoed as `ignoredArgs`), checks cash, debits via one ledger
   posting, appends the `MachineState` through `buyMachine` and records the
   purchase tax basis. A replay on the same day returns the same machine with
   `idempotentReplay: true` instead of charging twice.
4. **Effective** — the appended machine has `equipmentId: chisel_plow_12ft`,
   so `machineCapabilityVerdict` and `checkMachineConfigure` see a tractor-mount
   `till` implement; `fullConditionValueCents` and `resaleValueCents` feed NAV.
   `machineDelivered` reads its 0-day lead and makes it usable the same tick.
5. **Observable** — `get_machinery_status.machines` lists the plow with
   condition, hours, `hoursUntilService`, `grounded`, `delivered`,
   `coldExposureApplicable`, `fuelTankL: null`, and `setupHint` for a
   towing implement. The observation projection exposes field-level state, not
   the equipment catalog, but `get_machinery_status` is a provider-visible read.
6. **Settled / durable** — `recordPurchaseBasis` persists acquisition cost for
   tax; NAV machinery sums `machine.resaleValueCents`; invariants
   (`assertStateInvariants`) bound resale to the full-condition basis and
   reject a resale above it. The asset survives `runTick` and the year boundary
   with its identity intact.
7. **Repeatable / economical** — the seed is recorded; the plow is not
   `leased`, so `repossessExpiredLeases` cannot strip the opener. A lease path
   exists (first month due + 11 scheduled, lease return at expiry) but does not
   apply to the opening unit.

## Notes and gaps

- The opening unit's persisted `resaleValueCents` is 450,000¢ (600,000 × the
  0.75 used-sale haircut), not 600,000¢. The 600,000¢ figure is the catalog
  anchor and `resaleValueAtCondition` basis; NAV correctly holds at the
  engine's haircut value rather than the anchor (see Stage 10).
- A used chisel buy is a distinct catalog path (735,000¢ → condition 58, 2,000 h,
  NAV 304,500¢ after hours/age/haircut) but is not reachable while the opening
  plow is still owned because `duplicateEquipmentAcquisition` refuses a second
  unit; it becomes reachable only after `sell_machine`.
- Finding **CH12-004** (Low): the duplicate guard lives in the tool handler,
  not in `buyMachine`; direct engine callers can mint duplicates.
