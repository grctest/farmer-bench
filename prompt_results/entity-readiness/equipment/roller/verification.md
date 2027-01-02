# Verification — the roller

Re-derived on 2026-12-29 for `prompts/plan-prompt/equipment-21-roller.md`.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read from the current tree in this pass. Used for every functional claim. |
| `committed-artifact` | Committed test evidence (`tests/unit/entity-readiness/equipment-roller.test.ts`). Cited, **not executed**. |
| `runtime-probed` | **None.** No fixed-seed dispatcher run was executed. |
| `historical` | Prior audit text. Not used to establish current status. |

## Audit frame (for any future probe)

- Fixed seed: `1` (planned; not executed).
- Ruleset: `standard` (default `resolveRunConfig`).
- Opening scenario: `buildStartingState(catalog)` — 365-day standard opening.
- Horizon: 365 days, 4 phases/day (1,460 ticks).
- Runtime behaviour: **not re-probed**.

## Anchor verification

The prompt's section-4 anchor list was resolved against the current tree:

| Check | Result |
|---|---|
| Prompt `src/...#symbol` anchors checked | 38 |
| Files missing | 0 |
| Symbols missing | 0 |
| Exported symbols | 34 |
| Module-local (private) symbols that are live callers of `createMachinerySystem` | 4 (`applyMachineLayUp`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `applyMachineOdometer`) |
| Post-remediation symbols (`COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, `lay_up_machine`, `duplicateEquipmentAcquisition`) | 4/4 present |

The 4 module-local symbols are called inside `createMachinerySystem` on the live tick path
(verified), so being private is not a defect and is not reported as a finding.

## Route verification (source-verified)

| Route | Tool name | Domain | Order | Phase | Handler / engine |
|---|---|---|---|---|---|
| Discover | `get_machinery_status` | machinery | 43 | `*` | reads catalog + machine rows |
| Buy | `buy_machine` | machinery | 44 | M/A/E | `buyMachine`, ledger post |
| Lease | `lease_machine` | machinery | 68 | M/A/E | scheduled `lease_payment` rows |
| Configure | `configure_machine` | machinery | 47.5 | M/A/E | `checkMachineConfigure`, attachment stamp |
| Book roll | `start_work_order` | scheduler | 10 | M/A/E | `createOperationWorkOrder` |
| Bind | `activate_work_order` | scheduler | 12 | M/A/E | `machineCapabilityVerdict` + `activateWorkOrder` |
| Fuel | `refuel` | machinery | 73 | M/A/E | `fuelBurnAgainstReserve` / grade stamp |
| Service | `schedule_maintenance` | machinery | 47 | E | `runScheduledMaintenance` (Night) |
| Repair | `repair_machine` | machinery | 46 | M/A/E | `machineRepairQuote` |
| Lay-up | `lay_up_machine` / `unlay_machine` | machinery | 72.8 / 72.85 | M/A/E | `applyMachineLayUp`, Night |
| Sell | `sell_machine` | machinery | 45 | M/A/E | `machineSaleQuoteCents` |
| Auction | `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` | machinery | 45.5 / 45.6 / 45.7 | M/A/E | `auctionRealisedGrossCents` + `auctionSettlement` |

All of the above are in `TOOL_REGISTRY` via `machineryToolEntries` / `schedulerToolEntries`,
are agent-admitted (`isAgentAdmitted`), and none is a placeholder.

## Checks NOT performed

- No `bun test`, no full check chain, no scripted year, no live model provider.
- No fixed-seed dispatcher probe (no operator authorization).
- No modification of `src/`, tests, catalogs, config or `lat.md/`.

## What the source can and cannot prove

- **Proven from source:** the roller catalog row and literals, the full acquisition/lease use, the
  work-order path with the 75 hp / 6.1 m binding, the weather/wear/fuel/repair/lay-up/resale math,
  the chosen-path settlement and scoring, the invariants, and the specific defect ROLLER-01
  (zoned roll skips its agronomic effect).
- **Not proven from source:** that any full 365-day fixed-seed run completes cleanly through the
  dispatcher, nor that roller ownership/leasing is profitable on any seed. Both are marked
  unverified and must be re-probed with a fixed seed before the verdict could be raised.


## Post-implementation verification (this pass)

Fixes for all three findings landed in the shared tree and were verified with targeted tests only.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-roller.test.ts` | 21 pass / 2 fail — the 2 failures are pre-existing stale assertions in `R-04 / R-12` (`establishmentBonusPct` is consumed and reset to `0` at planting in `HEAD`, unrelated to these fixes); the 4 new `ROLLER-01`, `ROLLER-R-02`, `ROLLER-03` tests pass |
| `bun test tests/unit/engine/work-orders-zones.test.ts` | 28 pass / 0 fail (zone commit paths unaffected by removing `roll` from `ZONE_COMMITTABLE_OPS`) |
| `bunx biome check <4 touched files>` | clean (1 pre-existing `noShadow` warning in `zone-commit.ts`) |
| `bun test tests/unit/engine/machinery-labor.test.ts` | environment-limited: module-init import cycle in `scheduler/capacity.ts` from concurrent edits, no test ran |

Still not probed: a fixed-seed 365-day dispatcher run (`buildStartingState(catalog)`, seed `1`) —
profitability remains unverified.
