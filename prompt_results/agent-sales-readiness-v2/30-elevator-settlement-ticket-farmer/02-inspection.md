# Stage 2 - Inspection

Question: *does `inspectionDefectReveal` fire on a defective lot and change the grade the elevator sees?*

Verdict: **Functional for the defect reveal itself.** The reveal is seeded, deterministic, consumed by a real ladder downgrade and a real cash dockage, and the persisted result is printed on the ticket. Its disclosure and recovery surface is weaker.

Design-doc basis: `lat.md/compliance-trade.md` (Food safety; Chain audit and verification), `lat.md/marketing-channels.md` (Elevator and freight), `lat.md/events-markets.md` (Markets and prices).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | `quote_elevator_inspection` (order 54.6, read-only, phase `'*'`) and `settle_elevator` (order 54, `M/A/E`) |
| Reachable | Yes | both dispatched via `invokeTool` |
| Executed | Yes | probe `inspection` settles a risky lot and a control |
| Effective | Yes | grade `US No. 1 -> US No. 2`, cash `400,411 -> 383,345`, dockage `9,076c` |
| Observable | Partial | the reveal is only in the result when it fires or `inspect=true`; no pre-sale alert; `inspect` is echoed as an ignored arg though it is honoured |
| Settled/durable | Yes | dockage posts a balanced cash/marketing entry; the defect notice persists |
| Repeatable/economical | Yes | one draw per lot/day on the `events` stream |

## Trace

- Tool/schema: `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1403-2166`), `quote_elevator_inspection` (`logistics.ts:2258-2326`). Provider schema for `settle_elevator` carries `inspect` (`src/farmbench/tools/input-schema-fallbacks.json`, `settle_elevator` key list).
- Registration/availability: both in `logisticsToolEntries` (`logistics.ts:941`); no availability gate.
- Handler: settlement calls `inspectionDefectReveal` at `logistics.ts:1731-1740`; the read-only quote calls it at `logistics.ts:2291-2303`.
- Engine mutation: `src/farmbench/engine/elevator.ts#inspectionDefectReveal` (`elevator.ts:772-830`) draws `uniform(seed, 'events', day, \`inspection_defect:${lotId}\`, 0)`; defect rate is `clamp(0..0.5, 0.03 + max(0, moisture-15)*0.01 + (held>48 ? 0.02 : 0) + min(0.5, cracked)*0.2)`; dockage is `2%` of load value `INSPECTION_DEFECT_DOCKAGE_SHARE = 0.02`.
- Consumed downgrade: `logistics.ts:1741-1753` walks `BIN_GRADE_LADDER` one step; `inspectionDockage` enters `extraDockageCents` (`1914`), is subtracted from sale revenue (`1940-1963`) and printed as a `inspection_defect` ticket line (`1998`).
- Scheduler/Night caller: none; inspection is synchronous at settlement.
- Persisted state/invariants: `NOTICE-INSPECTION-<lotId>` (`logistics.ts:2049-2063`); the settlement record is persisted via `persistElevatorSettlement`.
- Observation/alert: no inspection alert names `quote_elevator_inspection`; the sales slice that would carry `inspectionRecommended` is pruned (stage 1).
- Ledger/NAV: cash credit / marketing debit for the dockage; grade downgrade flows through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476-718`).

## Probe evidence (`seed 1`, `bun /tmp/opencode/elevator-probe.ts inspection`)

```
revealingLot: "L-PROBE-I14"   (found by scanning ids against the same seeded draw)
control       {code OK, grade "US No. 1", cashDelta 400411}
revealed      {code OK, grade "US No. 2", cashDelta 383345,
               inspection {revealed true, defectRate 0.1, dockageCents 9076}}
```

The 17,066c difference is the grade effect (US No. 1 -> US No. 2, 2% of quote) plus the 9,076c hidden-defect dockage. The reveal is not re-rolled at sale: the same seed/stream/day/lot coordinate is used by the quote and the settlement, so the quote's `revealed` outcome is exact (its `expectedDockageCents` is still an expectation over quantity x price x share x rate, so the cents differ when the load price differs).

## What works

- Seeded, replayable, only downgrades, and the dockage is real cash, not a notice.
- The defect is disclosed on the result when it fires, and a notice records it.
- `quote_elevator_inspection` lets an agent price the exposure before settling.

## What is broken or missing

1. **F-18 (Low)** - `inspect` is honoured (it controls disclosure at `logistics.ts:2143`) but is listed in `ignoredArgs` (`logistics.ts:2112`), which tells the agent the value was discarded.
2. No observation or alert points at `quote_elevator_inspection`; the only enabling hints are the `settle_elevator` opportunity and the haul alert. The inspection quote is discoverable only by reading the tool list.
3. The defect rate has a 3% floor for a clean dry lot (`0.03`), which is not "near-zero" as `marketing-channels.md` describes; the calibration band is not published.

## How to fix

- Drop `inspect` from `ignoredArgs` (it is a visibility switch, not a discarded value) and document it as honoured.
- Add an `elevatorInspection` alert or opportunity with `enablingTool: quote_elevator_inspection` when a lot at the elevator is wet/long-held/cracked.
- Publish the defect-rate band and its calibration status, or lower the clean-lot floor.

## Regression scenarios

- Positive: for a fixed seed/lot/day, `quote_elevator_inspection` reports the same `revealed` flag the settlement consumes, and a revealed defect lowers both grade and cash exactly once.
- Negative: replaying the same settlement returns `ALREADY_SETTLED` with no second dockage; a clean lot is not downgraded by the reveal.
