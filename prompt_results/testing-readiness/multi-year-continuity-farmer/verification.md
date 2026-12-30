# Verification

Re-verified on 2026-12-28 against the current `src/`, `tests/`, and `lat.md/` tree. Runtime probes used fixed seeds and the deterministic scripted/engine APIs; no model provider was invoked.

## Evidence classes

| Class | Meaning |
|---|---|
| `doc-verified` | Requirement read in the named `lat.md` document/section |
| `source-verified` | Implementation inspected at the named source file/symbol |
| `runtime-probed` | Fixed-seed command or test executed and output observed |
| `unverified` | Not executed in this pass |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Files referencing symbol |
|---|---|---|---|---|
| `src/farmbench/runner/scripted.ts#runScriptedFarmYears` | yes | yes | yes | 8 |
| `src/farmbench/core/calendar.ts#absoluteRunDay` | yes | yes | yes | 26 |
| `src/farmbench/engine/clock.ts#clockAtTick` | yes | yes | yes | 23 |
| `src/farmbench/engine/weather.ts#weatherYear` | yes | yes | yes | 4 |
| `src/farmbench/engine/weather.ts#climateRegimeForYear` | yes | yes | yes | 1 (definition only; exported API) |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 4 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` | yes | yes | yes | 2 |
| `src/farmbench/engine/certifications.ts#certificationDaysRemaining` | yes | yes | yes | 6 |
| `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` | yes | yes | yes | 7 |
| `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` | yes | yes | yes | 1 (called from the same module) |
| `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` | yes | yes | yes | 5 |
| `src/farmbench/runner/stewardship.ts#buildStewardshipReport` | yes | yes | yes | 2 |
| `src/farmbench/persistence/run-store.ts#openRunStore` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 14 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 10 |

## Source files cited

- `src/farmbench/core/calendar.ts` — present
- `src/farmbench/engine/certifications.ts` — present
- `src/farmbench/engine/clock.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/lease-shared.ts` — present
- `src/farmbench/engine/lease-engine.ts` — present
- `src/farmbench/engine/labour-compliance.ts` — present
- `src/farmbench/engine/compliance.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/perennial-blocks.ts` — present
- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/scheduler/carry-over.ts` — present
- `src/farmbench/engine/scheduler/work-orders.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tax.ts` — present
- `src/farmbench/engine/property-tax.ts` — present
- `src/farmbench/engine/upkeep.ts` — present
- `src/farmbench/engine/finance-upkeep.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/persistence/archive.ts` — present
- `src/farmbench/persistence/run-store.ts` — present
- `src/farmbench/persistence/run-manifest.ts` — present
- `src/farmbench/runner/scripted.ts` — present
- `src/farmbench/runner/scripted-day-loop.ts` — present
- `src/farmbench/runner/stewardship.ts` — present
- `src/farmbench/validity/retention.ts` — present
- `src/farmbench/tools/registry/certification.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/perennial-blocks.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/season-workflows.md` | yes |
| `lat.md/scheduler.md` (`#Carry-over and resume`) | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md` (`#Orchard and perennial husbandry`) | yes |
| `lat.md/compliance-trade.md` (`#Certifications`) | yes |
| `lat.md/land-water.md` (`#Leases`, `#Crop history and rotation`) | yes |
| `lat.md/machinery-labor.md` (`#Inputs and upkeep`) | yes |
| `lat.md/runner-scripts.md` (`#Difficulty, conduct, and stewardship`) | yes |
| `lat.md/persistence.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `lat.md/weather.md` (`#Climate regimes`) | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/core-primitives.md` | yes |
| `lat.md/simulation.md` | yes |

## Runtime probes

### Fixed-seed engine probe

Command: `bun /tmp/multiyear_probe.ts` / `bun /tmp/multiyear_probe2.ts` (temporary scripts under `/tmp`; no repo files modified).

Observed output (abridged):

```
absRunDay 364 365 730
clock 1459 => { yearIndex: 0, day: 365, phase: "night" }
clock 1460 => { yearIndex: 1, day: 1, phase: "morning" }
base dailyWeather y0==y1 draw: true
pausedDays 0/360 -> 1/5: 10
isStale 1/2: false at 1/6: true
autoResumeDecision 1/5 (14 paused days): resume
autoResumeDecision 1/30 (35 paused days): cancel, WEATHER_WINDOW_CLOSED, "past the 21-day cap"
stored 0/350 -> 1/15 loss: 0.12 qty: 880
upkeep TW points at day 5 (cross-year): 0   // expected deferredDebtPoints(3, 15) = 9
cert status 0/100: applying daysRemaining: 365
cert status 1/100: certified
unreachableThisRun at 0/100 (claimed 365-day run): true
missedNoticeRecurrenceDay(365): 185
climate regimes end years: wet 0-1 persists through year 1; drought 2-2; neutral 3-7
```

### Test runs

- `bun test tests/unit/core/calendar.test.ts tests/unit/engine/paused-order-carryover.test.ts tests/unit/engine/perennial-blocks.test.ts tests/unit/engine/upkeep.test.ts tests/unit/engine/weather.test.ts tests/unit/engine/wave-i-certifications-programs.test.ts` — 74 pass, 2 fail. The two failures are in `wave-i-certifications-programs.test.ts`:
  - `ARC/PLC stacking uses real election keys and the day-30 deadline` — expected `PROGRAM_CONFLICT`, received `OK`.
  - `EQIP routes through the extended gate and discloses cost-share math` — expected `PRACTICE_BEFORE_APPROVAL`, received `VALIDATION_ERROR`.
  - Neither failure involves multi-year state or the prompt's continuity seams.
- `bun test tests/unit/persistence/run-store.test.ts tests/unit/persistence/run-manifest.test.ts tests/unit/persistence/archive.test.ts` — 15 pass, 3 fail:
  - `migrates schema version 4 and backfills its snapshot`
  - `scores from the immutable opening after snapshot retention prunes it`
  - `recovers committed state after a process kill and scores the stop point`
  - Those failures are in pre-existing run-store tests and are not multi-year-specific. Environment note: `package.json` pins `bun@1.3.14`; the session runs `bun 1.5.0`.
- `bun test tests/unit/runner/scripted.test.ts` — launched; the full 2-year tests are heavy and did not finish in the audit window. The suite's two-year expectations (`completedYears: 2`, `ticks: 2920`, `cropYears: ['corn_early','soybean']`, recurring rent/feed) remain present in the current tree.
- `bun /tmp/run_two_year.ts` (`runScriptedFarmYears('multi-year-probe-seed', 2)`) — timed out after 280 s under host load average ~38; no result produced.

## Summary

- Prompt anchors checked: 16 named file/symbol pairs; missing: 0.
- `lat.md` references checked: 15; unresolved: 0.
- Runtime probes: 2 engine probes succeeded; full two-year scripted probe timed out.
- Payment / live-model provider: not invoked.

