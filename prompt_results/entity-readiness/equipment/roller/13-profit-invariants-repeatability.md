# 13 — Profit, invariants and repeatability

**Verdict: Partially functional (source-verified; profitability not verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Purchase / lease / used basis reconciles | `buy_machine`, `leaseMachineCostCents`, `machineSaleQuoteCents` | source-verified | PASS — 700000¢ cash / 15750¢×12 lease / 367500¢ used; all priced from catalog |
| 2 | Diesel, attach and travel hours close | `machineFuelBurnL`, `ATTACH_SWITCH_HOURS`, `workWeatherContext`, `applyMachineWear` | source-verified | PASS — every charge reads persisted bucket state |
| 3 | Maintenance / breakdown / repair / lay-up settle once | `runScheduledMaintenance`, `machineRepairQuote`, `postOnceKeyedLedgerEntry`, `layUpToolEntry` | source-verified | PASS |
| 4 | Receivables and NAV close | `postLedgerEntry`, `scoreFarmRun`, `collectRawSums` | source-verified | PASS — machinery `resaleValueCents` + cash; sold machine removed |
| 5 | Invariants survive every tick / phase / year boundary | `assertStateInvariants` (`invariants.ts`), `runTick` summary + full validation | source-verified | PASS |
| 6 | Condition / hours / service memory persists across seasons | `applyMachineWear` fields persisted; `machineHoursUntilService` reads persisted hours; `machineLaidUpForYear` is year-keyed | source-verified | PASS — a second season reads the same state |
| 7 | Roll state survives the next phase | `field.lastRollYearIndex/Day`, `cropStand.crust*` persisted | source-verified | PASS |
| 8 | Zoned roll produces the intended consequence | `ZONE_COMMITTABLE_OPS` / `applyZoneCompletion` | source-verified | **FAIL — ROLLER-01** (see stage 10) |
| 9 | Fixed-seed 365-day roller run completed | (none run) | — | **NOT PROBED** |
| 10 | Roller profitability established | (none run) | — | **NOT ESTABLISHED** — reference profitability and generic seeds do not prove this implement |

## Source-derived economics (illustrative only — not a probe)

- Cash purchase: **700000¢**. Lease: **15750¢/month × 12 = 189000¢/yr**.
- Working rate for a 6.1 m roller at the published 6 kph work speed and 0.8 efficiency is roughly
  **7.2 ac/h** (from `planOperation`: width × speed × efficiency). A 40-acre pass is therefore
  ~5.5 engine-hours; the 75 hp tractor burns 7 L/h (`fuel_l_per_hour: 7`), so ~38.5 L × 1.35¢/L
  ≈ **5200¢** per 40-acre pass before terrain uplift.
- The agronomic upside is at most a **+2.5%** establishment/yield-potential leg
  (`ROLL_BONUS_LEG`) for an in-window fit pass, plus the unquantified crust-avoidance recovery.
  Whether that covers the purchase/lease plus fuel/wear depends on the crop value, the number of
  acres actually rolled, and the season's rain — all seed-dependent.
- **Conclusion:** technical support exists end to end (minus ROLLER-01), but no economic claim is
  made. A fixed-seed 365-day dispatcher probe is required to decide profitability.

## Trace

- **Public tools / actions / schemas.** `buy_machine`, `lease_machine`, `start_work_order`,
  `activate_work_order`, `refuel`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`,
  `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration and availability predicate.** `TOOL_REGISTRY` → `providerVisibleTools`;
  phase gates as listed per stage.
- **Handlers.** All roller handlers described in stages 01–12.
- **Engine mutation.** Persisted to `state.machinery.machines`, `state.fields`, `state.ledger`,
  `state.finance`, `state.workOrders`, `state.machineAuctions`, `state.scheduled`.
- **Scheduler / Night caller.** `createSchedulerSystem`, `createMachinerySystem`,
  `machineryLeaseNight` (obligations).
- **Persisted state and invariants.** `assertStateInvariants` (full hub) and
  `assertSummaryInvariants` on every tick; post-invoke in the dispatcher.
- **Observation / alert.** `get_machinery_status`, `get_field_status`, `get_observation` alerts.
- **Ledger / NAV settlement.** All cash moves through `postLedgerEntry`/`postOnceKeyedLedgerEntry`
  and `applyEffects`; NAV from `scoreFarmRun`.
- **Exact source symbols.** `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
  `src/farmbench/engine/tick.ts#runTick`.
- **Evidence class:** `source-verified`; the committed acceptance suite
  (`tests/unit/entity-readiness/equipment-roller.test.ts`) is `committed-artifact`.

## Findings raised

- **ROLLER-01 (High)** — carried from stage 10: the zoned roll path loses the agronomic effect, so
  even the illustrative +2.5% upside is not earned on zoned fields.
- **ROLLER-R-02** — carried open.
- **ROLLER-03** — carried open.
