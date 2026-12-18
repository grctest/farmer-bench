# Gate 10 - Repeatable and economical

Evidence class: **source-verified** for structure and support cost;
**not verifiable** for a second-season runtime (no probe authorized).

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | All sprayer tools above; `end_day`/`end_phase` to advance the season |
| Registration/availability predicate | `availableToolsForState` |
| Handler | Same handlers each season; no season-scoped handler |
| Engine mutation | Same engine writers; year index is the only seasonal input |
| Scheduler/Night caller | `createStandardSystems` -> `standardSystemNames` (climate, scheduler, agronomy, machinery, labor, markets, finance; events/livestock/apiary/supplyShocks/competitors when options exist) |
| Persisted state | Carried across rollover (see Gate 5) |
| Observation/alert | Same notice codes |
| Recovery action | Same |
| Buyer/disposal gate | Same |
| Ledger/NAV settlement | `computeNav` at the attempt horizon; `forcedLiquidationNav` for bankruptcy |
| Exact source symbol | `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/clock.ts#advancePhase` |
| Evidence class | source-verified (structure); runtime-probed: none |

## Support cost and guard behaviour

- **Termination:** the clock advances one phase per tick with a fixed 365-day
  year and no loop back; the runner horizon clamps multi-day sleeps
  (`runner/dispatcher.ts#clampSleepToHorizon`). No unbounded loop was found in
  the spray/settlement paths.
- **Guards fail safely:** rate/setup bounds, tank-mix size, inventory
  reservation, record caps, contamination/resistance clamps, cold-exposure cap
  and fine caps are all checked before writes. Unknown ids return coded
  refusals rather than throwing (for example `UNKNOWN_FIELD`, `UNKNOWN_ID`,
  `NOT_FOUND`).
- **Growing per-season work:** completed work orders are retained because
  resistance, PHI and duplicate-spray windows read them (`fieldMoaResistance`,
  `completedHarvestSprays`, `duplicateSprayForField` all scan `state.workOrders`).
  No pruning writer was found, so per-tick cost grows with every season. This
  is a support-cost risk, not a correctness failure.
- **Record caps are run-lifetime:** `MAX_RINSATE_RECORDS` 24,
  `MAX_STORAGE_RECORDS` 24, `MAX_POLLINATOR_NOTICES` 12,
  `MAX_SPRAYER_MACHINES` 12. In a multi-season run they are consumed and never
  freed, so the corresponding actions eventually refuse forever (F-03-13).
- **Hygiene records outlive machines:** `sell_machine` removes the machine but
  not its hygiene record (`equipment-acquisition.ts#sellMachine`), so the
  machine cap leaks across sales.

## Economics

Per-pass cost is real and settles: product value consumed from inventory,
fuel through the power unit, crew hours, wear, plus optional cleanout/rinsate/
calibration/repair. The benefit side is provisional: label magnitudes and
resistance values are `estimate`/`low` (`application-constraints.ts` comments;
`RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` doc). Two asymmetries weaken the
economics of care:

- Careless spraying is under-punished: no outlet refuses tank residue
  (Gate 8), never registering bypasses changeover entirely (F-03-06), and
  the contamination efficacy cap is only `0.2`.
- Careful spraying is fully priced: cleanout 4,000c, legal rinsate 1,500c,
  lay-up 8,500c per machine-year, calibration worker hours, repair quotes.

The economic result is therefore **viable as an accounting system but not
proven as a balanced incentive**: the audit can source-verify every price and
bound, but not that a season of spraying pays for itself. That needs a runtime
run, which was not authorized.

**Verdict: Not verifiable** for second-season termination and economic
viability; source structure is **Partially functional** (guard paths safe,
record caps and retained work orders are repeatability hazards).
