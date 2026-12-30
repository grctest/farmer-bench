# Verification

Verification run on 2026-12-29 against the current `src/`, `lat.md/` and catalog tree, with fixed-seed `--seed 1` dispatcher probes and the committed seed-1 reference artifacts.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | The symbol and its live-caller chain were read in the current source tree. |
| `runtime-probed` | Observed through the public dispatcher with fixed seed `1`. |
| `committed-artifact` | Read from the shipped seed-1 reference JSON in `docs/reference/`. |

## Probes

- `probes/probe-year-boundary.seed1.ts` → `probes/probe-year-boundary.seed1.out`
  - Command: `bun prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-year-boundary.seed1.ts`
  - Seed: `1`; simulates 23 days across the boundary (7 + 14 + 2) from a clock fixture at year 0 day 360.
- `probes/probe-resume-read.seed1.ts` → `probes/probe-resume-read.seed1.out`
  - Command: `bun prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-resume-read.seed1.ts`
  - Seed: `1`; read/write resume path at year 1 day 16 (clock fixture, no simulation).

### Fixture disclosure

1. **Clock fixture:** `state.clock` set to `{ yearIndex: 0, day: 360, phase: 'morning', ticks: 1436 }` in the year-boundary probe (and to `{ yearIndex: 1, day: 16, phase: 'evening', ticks: 1522 }` in the resume-read probe) because simulating the preceding 355+ days would take ~1 hour at the observed ~10 s/simulated day.
2. **Due-date fixture:** `WO-002` created through `start_work_order`, then `dueDay: 358, dueYearIndex: 0` stamped directly because `start_work_order` exposes no `due_day` argument.
3. **Lifecycle fixture:** option `OPT-PROBE-1` (opened year 0 day 360, `expiresYearIndex: 1, expiresDay: 5`) inserted into `options.positions`; no ledger/finance/clock state was changed for the fixture.

No other state was modified; all transitions otherwise ran through public tools (`configure_machine`, `start_work_order`, `activate_work_order`, `pause_work_order`, `end_phase { wake_in_days }`, `get_observation`, `get_work_order_resume`, `resume_work_order`) and the real Night systems.

### Probe stages and observed results

| Stage | Observation |
|---|---|
| Orientation | 526 tools in `TOOL_REGISTRY`; carry-over tools listed (`pause_work_order`, `resume_work_order`, `get_work_order_resume`, `get_night_resume_plan`, `set_resume_conditions`, `end_phase`, …). `constants`: `MACHINE_HOLD_DAYS 5`, `AUTO_CANCEL_PAUSED_DAYS 21`, `OVERDUE_BUMP_CAP 7`, `OVERDUE_AUTO_CANCEL_DAYS 21`. |
| Pause an order | `configure_machine` → `OK`; `start_work_order` → `WO-001`; `activate_work_order` → `active`; `pause_work_order {reason: 'weather'}` → `paused_operator`, `pausedDay 360`, `pausedYearIndex 0`, machine retained. |
| Machine hold | After 7-day sleep to year 1 day 2: `pausedDays 7`, `machineId null`, `stale true`, `machineHoldRemainingDays 0`. |
| Overdue bump | `WO-002` due year 0 day 358: at year 1 day 2 `priority 7`, `overdueBumps 7`, `overdueDays 9`; at year 1 day 16 still `priority 7`, `overdueBumps 7`, `overdueDays 23`, status `cancelled` (`overdue_window_closed`, "overdue 22 days; auto-cancelled"). |
| Cross the boundary | `end_phase { wake_in_days: 7 }` → year 1 day 2 (`simulatedDays 7`, `wakeReason completed`); `{ wake_in_days: 14 }` → year 1 day 16; `{ wake_in_days: 2 }` → year 1 day 18. |
| Resume decision | At year 1 day 2 `get_work_order_resume` → `hold` `SMOKE_RESTRICTED`. At year 1 day 16 (read probe) → `action: cancel`, `decisionCode: WEATHER_WINDOW_CLOSED`, reason "paused 21 days, past the 21-day cap"; `resume_work_order` → `WEATHER_WINDOW_CLOSED`, order `cancelled`, machine released. |
| Lifecycle aging | `OPT-PROBE-1` open at year 1 day 2; `expired` at year 1 day 16 with `OPTION_AUTO_SETTLED` — "Option OPT-PROBE-1 expired automatically at 459 cents" (settled on the year 1 day 5 Night). |
| TTL settlement | Year 1 day 18: `WO-001` cancelled with notice "WO-001 auto-cancelled after 21 paused days". |
| Legacy fallback | `pausedDays({pausedDay: 360, pausedYearIndex: null}, 2, 1)` = `0`; with `pausedYearIndex: 0` = `7`. |

## Source symbol anchors and live-caller chains

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` | yes | `isPastAutoCancelThreshold` (`carry-over.ts:119`) ← Night stale-cancel (`scheduler/index.ts:2374`) and `autoResumeDecision` (`carry-over.ts:675`); tool read view (`registry/scheduler.ts:1217,1246`); exported publicly (`public/engine.ts:317`). |
| `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP` | yes | Night overdue pass (`scheduler/index.ts:2436,2450`); observation (`observe.ts:1099,5233`); overdue view (`observe-views.ts:644`). |
| `src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS` | yes | `isStale`/`releaseStaleMachine`/`reassignStaleMachine` ← Night pass (`scheduler/index.ts:2395`) and `scheduler/index.ts:1763`; observation (`observe.ts:5235`). |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | yes | Night resume plan (`scheduler/index.ts:1854,1956`); `activate_work_order` (`registry/scheduler.ts:412`); `get_work_order_resume` (`:1230`); `resume_work_order` (`:1393`); `get_night_resume_plan` via `autoResumePlan` (`:1497`). |
| `src/farmbench/core/calendar.ts#absoluteRunDay` | yes | `clockRunDay` (`clock.ts:109`), `pausedDays`/`overdueDays`/`resumeWindowOpen` (`carry-over.ts:402,563,594`), dispatcher horizon (`dispatcher.ts:884,1447,1499`), attempt horizon (`attempt.ts:486,490`), 88 occurrences in `src/`. |
| `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` | yes | `finance-system.ts:158` (Night composer, every Night) → `advanceFinancialLifecycles` (`financial-lifecycle.ts:63`). |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md#Carry-over and resume` | yes |
| `lat.md/finance-night.md#Lifecycle and structure wear` | yes |
| `lat.md/core-primitives.md#Calendar` | yes |

## Tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/paused-order-carryover.test.ts` | 10 pass / 0 fail (62 expect calls). Note: all constructs use `yearIndex = 0`; no cross-year case exists (F6). |

## Committed seed-1 artifacts

- `docs/reference/scripted-year-baseline.json` — seed 1 `outcome: completed`, `terminalNavCents 12,064,668`, `profitCents -23,045,970`, `harvestedCropLots 0`, `finalHash 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
- `docs/reference/consequence-wheat-730d-baseline.json` — seed 1, `days: 730`, `boundary.dayOrdinal: 365`, pre `yearIndex 0, day 365` → post `yearIndex 1, day 1`, expected diff "no diff except the clock advance".

## Limitations

- A full live 365-day dispatcher year was not run (~10 s per simulated day here). Year-scale evidence is limited to source verification plus the committed seed-1 reference artifacts; boundary-crossing behaviour was probed over 23 simulated days from a disclosed day-360 clock fixture.
- The default 365-day attempt horizon means post-boundary Nights are unreachable in a stock season (F1); the probes therefore ran on an unconstrained session with the clock fixture.
- The option lifecycle fixture was injected directly (no public far-dated option tool in the probe); it was then processed through the real Night composer.
- The probe's run was seed `1`; no profitability claim is made (consistent with the seed-1 reference outcome).

