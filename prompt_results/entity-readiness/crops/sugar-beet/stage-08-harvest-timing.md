# Stage 08 - Harvest timing: right, too early, too late (sugar beet)

**Stage question:** Does the Sep 20-Nov 15 window price early (low sucrose, high tare, immature roots) and late (freeze, rot, breakage, mud) lifts, is root moisture consumed on a root-grade path, and does a frost-before-completion forecast change the decision rather than only appear as a notice?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_field_status`, `harvest_field`. |
| Reachable | Pass | source-verified | Machine + mature crop. |
| Executed | Pass | source-verified | Harvest settles. |
| Effective | Pass | source-verified | Delay/water move sugar/tare. |
| Observable & recoverable | Pass | source-verified | Sugar quality projection; frost gate. |
| Settled & durable | Pass | source-verified | Grade/shear persists on lot. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

- Window Sep 20-Nov 15: `sugar_beet.json:42-52`.
- Root moisture: `harvest-moisture.ts#estimateFieldHarvestMoisturePct`; catalog root profile 75%.
- Moisture discount: `harvest.ts#moistureDiscountCents`.
- Quality vs delay/water/N: `sugarBeetQuality` (`crop-quality.ts:320-352`) - sugar falls `0.05/day` after 14 delayed days, tare rises `0.15/day` after 10.
- Clamp holding window 240-720 h: `grain-handling.json`; `rootHoldingDays('sugar_beet')` = 20.
- Frost gate: `weather.ts#frostHarvestGate`; `water-rights.ts#frostHarvestGateForField`.
- Early/low-sugar grade: `sugarBeetGradeForMeasuredQuality` (US No.1 >=16% sugar, <=10% tare; US No.2 >=14%/14%).

## End-to-end trace

1. **Tool** - `harvest_field`.
2. **Schema** - field/machine/settings.
3. **Handler** - `createHarvestWorkOrder`.
4. **Engine mutation** - harvest overlay sugar/tare -> grade/value/quantity.
5. **Scheduler/Night** - activation binds lifter.
6. **Observation** - sugar quality, frost gate.
7. **Ledger/NAV** - harvest costs; lot value.
8. **Invariants** - unit/quantity/value safe integers.

## Source-verified specifics

- Quantity shrinks by tare: `quantityFactor = 1 - sugar.tarePct/100` (`crop-quality.ts:966`), so soil on roots is directly deducted.
- Sugar beet value factor ranges 0.75-1.2 from sugar/tare (`crop-quality.ts:297-308`).
- `lifterBreakagePct` is recorded in the harvest report for sugar beet (`crop-completion-harvest.ts:1150` area), and a non-scoped lifter adds 6 tare points.

## Gaps

- No probe that a frost forecast blocks or changes the harvest. Source has the gate; whether the *decision* changes is behavioural and unproven.
- No drydown forecast field located for sugar beet.
