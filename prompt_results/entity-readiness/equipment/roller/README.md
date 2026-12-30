# The roller — FarmBench individual-entity audit

Audit of the `roller` ("Roller") implement in FarmBench: catalog identity, acquisition,
work-order binding, wear, repair, lay-up, crop effect, resale and NAV.

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/equipment-21-roller.md`.

## Verdict

**Partially functional**

- **Technical support:** the whole roller loop is present and wired in current source
  (catalog → buy/lease → configure/activate → roll work order → wear/fuel → service →
  repair → lay-up → resale/auction → scoring). One real capability gap was found:
  a **zoned** roll order (the default opening fields carry zones) commits only the
  residue reduction and stamp through `applyZoneCompletion`, and the scheduler skips
  `applyFieldOperationCompletion`, so the crust-breaking / emergence / establishment
  effect is lost on every zoned roll path. (`ROLLER-01`, High.)
- **Economic result:** not verified. No fixed-seed 365-day dispatcher probe was run
  (no operator authorization), so seller-side roll profitability is unproven. The
  source supports the economics, but does not establish a profitable roller enterprise.

## Audit frame

| Field | Value |
|---|---|
| Fixed seed | `1` (planned probe seed; **not executed**) |
| Ruleset | `standard` (default `resolveRunConfig`) |
| Opening scenario | `buildStartingState(catalog)` — 365-day standard opening (catalog bundle) |
| Horizon | 365 days / 4 phases a day (1,460 ticks) |
| Runtime probe | **not performed** |

## Evidence classes used

- `source-verified` — read from the current tree in this pass.
- `committed-artifact` — committed test/script evidence (e.g. `tests/unit/entity-readiness/equipment-roller.test.ts`).
- `runtime-probed` — none in this pass.
- `historical` — prior report content, not used to establish current status.

## Stage results

| # | Stage | Verdict | Key source |
|---|---|---|---|
| 01 | Identity, catalog and discovery | Fully functional | `catalog/data/equipment.json` roller row; `EQUIPMENT_OPERATIONS` |
| 02 | Acquisition: cash, lease, used | Fully functional | `buy_machine`, `lease_machine`, `leaseMachineCostCents` |
| 03 | Work enabled and compatibility | Fully functional | `checkMachineConfigure`, `machineCapabilityVerdict`, `activate_work_order` |
| 04 | Best and worst field conditions | Fully functional | `weatherWearMultiplier`, `isTrafficable`, `machineWorkRateFactor` |
| 05 | Settings and calibration | Fully functional | `calibrationKindsForMachine` → `[]` for roller |
| 06 | Operation, capacity and refuel | Fully functional | `machineFuelBurnL`, `fuelBurnAgainstReserve`, `refuel` |
| 07 | Wear, service and breakdown | Fully functional | `applyMachineWear`, `breakdownHazard`, `runScheduledMaintenance` |
| 08 | Repair and parts | Fully functional | `machineRepairQuote`, `repair_machine` |
| 09 | Winter lay-up and cold start | Fully functional | `lay_up_machine`, `applyMachineLayUp`, `machineColdExposureLossPct` |
| 10 | Crop and enterprise interaction | **Partially functional** | `applyFieldOperationCompletion` roll branch is lost on zoned orders (`ROLLER-01`) |
| 11 | Resale, auction and NAV | Fully functional | `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `scoreFarmRun` |
| 12 | Failure modes and recovery | Fully functional (source) | rejection codes + `enablingTool`; `assertStateInvariants` |
| 13 | Profit, invariants and repeatability | **Partially functional** | invariants/durability verified; profitability not probed |

## Findings summary

| Id | Severity | Title | Status |
|---|---|---|---|
| ROLLER-01 | High | Zoned roll skips the crust/emergence/establishment effect | Open |
| ROLLER-R-02 | Low | `crustingStandFactor` remains a deprecated alias with no production caller | Open (carried) |
| ROLLER-03 | Low | `mudWorkHours` also accrues frozen-ground and forced-work hours | Open |

See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regression scenarios.

## Report contents

- [verification.md](verification.md) — evidence classes, symbol/route checks, what was not probed
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-used.md](02-acquisition-cash-lease-used.md)
- [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md)
- [04-best-worst-field-conditions.md](04-best-worst-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-crop-enterprise-interaction.md](10-crop-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)

## Method

- Source-first: every claim below was re-derived from the current tree. Prior audit
  material was not consulted for status.
- All checks in this pass are `source-verified` unless marked `committed-artifact`.
- No `bun test`, full check chain or live model provider was run.
- The `src/`, tests, catalogs, config and `lat.md/` trees were not modified.
