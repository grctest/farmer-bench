# Gate 5 - Persistent

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days; 730-day carryover rows assessed from
source (not executed). Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | none needed for persistence; `end_day` advances the clock, `settle_elevator`/payroll settle receivables |
| Registration/availability predicate | n/a |
| Handler | `src/farmbench/engine/clock.ts#advancePhase`; settlement handlers |
| Engine mutation | clock rollover only changes `yearIndex`/`day`/`phase`/`ticks`; no machinery, inventory or standing reset is written |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` year-scoped lay-up (`machineLaidUpForYear`); `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` uses absolute days |
| Persisted state | condition, engineHours, odometerKm, fuel, wetHoldingHours, storageQuality/storageLossPct, grade, co-storage stamps, buyer standing, receivables ledger, delivery-miss standing |
| Observation/alert | year-stamped notices (`NOTICE-...-<yearIndex>-<day>-...`); `get_machinery_status`; `get_market_standing` |
| Recovery action | repair/service/settle after rollover |
| Buyer/disposal gate | standing persists; blacklist persists in `marketSalePaths.blacklistedBuyers` |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#computeNav` reads the same persisted state at any day |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/machinery.ts#machineLaidUpForYear`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` |
| Evidence class | source-verified |

## Year-boundary checks (source-derived)

- No reset writer: `advancePhase` is a pure clock transition; searches for
  rollover writers in `src/farmbench/engine/**` show year-index comparisons and
  year-scoped stamps (lay-up, leases, payroll, promotions) but no code that clears
  truck condition, engine hours, odometer, fuel, wet holding, grade, storage
  quality or buyer standing at day 365.
- Trailer-bed cleanout history is bounded (24 records) and year-stamped; a
  cross-year cleanout comparison uses `yearIndex * 365 + day` ordinals.
- Delivery bookings carry `dueYearIndex`, and missed-window penalties use an
  absolute day, so a booking made for next year is not missed early.
- Receivables live in the ledger (`receivables` account) and are NAV-priced, so a
  delayed payment survives the boundary (730-day horizon row).
- Repair debt: machine `outOfService`/`readyTick` persist; `machineRepairQuote`
  resume lists persist as `repairResumeWorkOrderIds` and are rewritten per job.
- Wet holding persists even after the lot reaches the elevator
  (`storageStructureId: 'elevator'` lots are still inventory and still advance
  their wet clock in the Night/phase pass).

## Caveats

- Spill and trailer contamination persistence cannot be observed because those
  seams are unreachable (F-05-04/F-05-05).
- No 730-day run was executed; the assertions are source-derived.

## Verdict

**Pass** for the documented persistence boundaries: wear, repair debt, lot
provenance, wet holding, receivables and standing survive the year boundary.
