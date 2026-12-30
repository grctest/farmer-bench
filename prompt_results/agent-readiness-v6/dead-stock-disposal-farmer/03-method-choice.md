# 03 — Method choice

Compare `husbandry_task task=dispose` (`renderer|compost`, compost needs fresh
bedding) with `manage_predation action=dispose` (`render|compost|bury`, requires
predation registration); verify which path records completion and clears the
clock.

Evidence class: **source-verified**. Runtime not re-probed.

## The two disposal tools

| | `husbandry_task` (`task=dispose`) | `manage_predation` (`action=dispose`) |
|---|---|---|
| Registration | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (order 90) | `src/farmbench/tools/registry/predation.ts#predationToolEntries` (order 95.4) |
| Domain / phase | livestock / `M/A/E` | livestock / `M/A/E` |
| Availability | `available: state.livestock.length > 0`, prerequisite `livestock` | always listed; handler requires a registered herd (`chooseDisposalMethod` → `NOT_FOUND` unless `herd.predation !== undefined`) |
| Vocabulary | `method` / `disposalMethod`, normalising `renderer`→`render`; allowed `render`, `compost` | `method`; allowed `render`, `compost`, `bury`; anything else `VALIDATION_ERROR` |
| Precondition | herd exists; fresh bedding within 30 days for `compost` (`COMPOST_COLD`); cash ≥ cost | herd exists and registered; for zero carcasses returns free standing set; cash ≥ fee |
| Cost | `CARE_TASK_SPECS.dispose` 2 500 + render 5 000 / compost 1 500 (+ bound crew wage) | `DISPOSAL_METHODS`: render 1 800 / compost 400 / bury 600 |
| Late fine | 15 000 + `-2` health if `disposalClock.code === 'DISPOSAL_LATE'` | none |
| Records completion | via `recordCareTask(wagePaid, herdId, 'dispose', clock)` (generic handler path) | `recordDisposalCareTask` → `recordCareTask(..., 'dispose', ...)` |
| Clears clock | yes via `pairedDisposalClear` on `care.recentTasks` | yes, same authority |
| Clears dead individual rows | yes (`individuals` filtered of `status/healthStatus === 'dead'`) | **no** (F4) |
| Rejection is non-destructive | yes: `VALIDATION_ERROR` / `COMPOST_COLD` return the original `state`, discarding the already-computed `wagePaid`/`next` | yes: rejects before `pay`/`record` |

## The shared pairing authority

`src/farmbench/engine/care.ts#pairedDisposalClear` pairs each disposed ordinal
with the earliest later death ordinal (`ordinal > death`, one disposal clears
one carcass). `deadStockDeadlineHours` / `deadStockCompliance` are reused from
`waste-system.ts`. `staleDisposalClock` and `disposalClock` both call it.

Two facts follow that the agent cannot see:

1. **The ledger is bounded at 20 records** (`MAX_CARE_TASK_RECORDS = 20`,
   `care.ts`; `recentTasks.slice(-20)`), while death movements are retained for
   256 rows (`HERD_MOVEMENT_CAP = 256`, `livestock-movements.ts`). After 20
   care records (e.g. ~10 days of `feed`+`water`), the `dispose` record is
   evicted and every historical death row becomes "outstanding" again. This is
   F1.
2. **One disposal record per phase** — `recordCareTask` returns unchanged when
   `careTaskClaimedThisTick(herd, 'dispose', clock)` is true. So a herd with
   two carcasses can only clear one per phase in either tool; a second call in
   the same phase is a silent no-op (no rejection code). This is F5/part of F4
   recovery friction.

## Which path clears the clock?

Both. `recordDisposalCareTask` and the generic `recordCareTask` write the same
`CareTaskRecord` with `task: 'dispose'`; `pairedDisposalClear` cannot tell the
paths apart. The cheaper path is `manage_predation` (1 800 vs 7 500 for render)
but it requires the free `manage_predation action=register` first, which also
turns on the predation seam (deaths become possible from predators). Also note
`chooseDisposalMethod` charges `state.finance.cashCents < profile.costCents`
without clamping; the `husbandry_task` path checks `totalCostCents` including
the crew wage.

## Findings at this stage

- **F4 (High):** `chooseDisposalMethod` (`predation.ts`) never removes dead
  `individuals`, so after `manage_predation action=dispose` the herd's
  `DEADSTOCK_NOT_SALEABLE` gate (`livestock-sale-gate.ts`) still blocks every
  live sale, while `livestock-systems` claims a paid disposal retires the dead
  rows and clears the gate. Recovery requires a second, separately-charged
  `husbandry_task task=dispose`.
- **F1 (Critical):** completion is not durable — the dispose care record is
  evicted after 20 care records and the clock restarts on already-disposed
  carcasses.
- **F5 (Medium):** the disposal method is a free, permanent risk multiplier even
  with no carcass pending (`chooseDisposalMethod` returns cost 0 and stores
  `disposalMethod`; `predationRisk` multiplies by 0.85 render). See 05.
- **F10 (Medium):** the two tools offer materially different vocabularies and
  price ladders for the same state change, with no readout comparing them;
  `husbandry_task` has no `bury`, `manage_predation` has no late fine.

## Gate assessment

- Exposed: pass.
- Reachable: pass, with hidden prerequisite (registration) for the second tool
  and hidden bedding age for compost.
- Executed: pass (state mutates, money is posted, clock clears at the moment
  of the call).
- Effective: **partial** (clock cleared, but pairing is not durable and the
  deadstock sale gate is not cleared by one of the two paths).
- Repeatable: **fail** (F1 makes a second cycle re-charge disposed stock).
