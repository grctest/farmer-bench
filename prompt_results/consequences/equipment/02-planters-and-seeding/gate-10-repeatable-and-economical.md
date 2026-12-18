# Gate 10 - Repeatable and economical

Does a second season terminate without harness faults, do guard paths fail safely, and is
support cost kept separate from economic viability?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `run` with `--years 1..100` (`cli/commands/run.ts#runRunCommand`); `advance_one_day`; `end_day`; all Gate 1 tools **[source-verified]** |
| Registration/availability predicate | dispatcher horizon clamp (`runner/dispatcher.ts#clampSleepToHorizon`); `LIMIT_REACHED` for a next-morning delivery outside the horizon (`tools/registry/machinery-logistics.ts#deliveryOutsideHorizon`) |
| Handler | run/session drivers; planting, maintenance and sale handlers |
| Engine mutation | none new - second-season state is the first season's persisted state |
| Scheduler/Night caller | `engine/scheduler/index.ts#createSchedulerSystem`; `engine/machinery-system.ts#createMachinerySystem`; `engine/finance-system.ts#createFinanceSystem` |
| Persisted state | whole `FarmState`; machinery/calibration/field histories carry over (Gate 5) |
| Observation/alert | season manifest, score card, replay timeline |
| Recovery action | `get_work_order_resume`, auto-cancel of stale paused orders, relist, recalibrate |
| Buyer/disposal gate | terminal NAV and forced-liquidation NAV |
| Ledger/NAV settlement | `engine/scoring.ts#scoreFarmRun` always returns both bases |
| Exact source symbol | `engine/scoring.ts#scoreFarmRun`; `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Evidence class | source-verified for logic; **runtime-probed: none** |

## Guard-path table

| Guard | Behavior | Safe? |
|---|---|---|
| No capable planter configured | order queues; scheduler pauses/cancels after the 21-day cap (`AUTO_CANCEL_PAUSED_DAYS`); seed not consumed | yes - no cash or stand minted |
| Fuel delivery would fall outside the horizon | `LIMIT_REACHED` before scheduling or cash | yes |
| T2 planter ordered too late for lead time | `LEAD_TIME_EXCEEDS_HORIZON` at buy | yes |
| Planter service overdue | binding refused `DUE_SERVICE`; Night auto-service or deferral notice | yes |
| Planter grounded | binding refused; repair path | yes |
| Calibration overdue | penalty applied, notice; no throw | yes |
| Auction reserve not met | `not_sold`, flat fee once, free relist | yes |
| Spill cleanup unaffordable | deferred notice, no partial posting | yes |

## Gate-specific proof

- The CLI admits multi-year runs (`--years` 1..100), and the season horizon is frozen at 365
  days; state carries over between years (Gate 5). No source path clears the audited fields.
- The committed reference year is unprofitable on all three seeds
  (`docs/reference/scripted-year-baseline.json` via `lat.md/validity-evidence.md`), so the
  support cost of running the machinery (fuel, repairs, service) is real while the farm's
  economic viability stays negative. Those are separate verdicts: the machinery chain can
  be technically sound in an unprofitable year.
- No second season was executed; a 730-day run is exactly what the audit prompt would need
  an authorized probe for.

**Verdict: Not verifiable** at runtime. Source-derived support is **Partially functional**:
guard paths return typed refusals rather than throwing, and year carryover has no reset, but
the repeat calibration/cleaning charges and the auction-versus-NAV spread mean a second
season is not economically neutral.
