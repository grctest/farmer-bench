# Stage 6 - Lifecycle and seasonal timing

## Verdict

**Partially functional.** The seasonal clock, split gate, requeening recovery and winter-loss settlement are real and persisted, but split recovery can never trigger because no writer sets `lastSplitTick` (HB-05), and the exported `deriveSplitReady`/`splitRecoveryUntilTick` helpers have no live caller (HB-07).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=split`; split readiness and blockers are published by observation and `get_apiary_quality` | `manageBeesSplit`, `src/farmbench/engine/observe-views.ts` | source-verified |
| Reachable | Split needs a live queenright colony, >= 10,000 population, >= 50% health, no withdrawal, >= 5 kg syrup, enough season left, room under 30 colonies, and a `colony-split` lot | `src/farmbench/engine/apiary-gates.ts#splitGate`, `manageBeesSplit` | source-verified |
| Executed | Split halves population, honey, syrup, syrup value and winter deficit; the daughter gets a fresh monotonic id, `queenless` status and the parent's placement; the high-water mark is persisted | `manageBeesSplit`, `allocateColonyId` | source-verified |
| Effective - season | Nectar days 60-240 gate honey production; non-nectar days consume the 15 kg winter ration; day 365 night settles per-colony winter loss from feed deficit, mite load and queen status (base 30%, band 25-35%) | `createApiarySystem`, `src/farmbench/engine/calibrated-livestock.ts#winterLossFraction` | source-verified |
| Effective - queen recovery | A daughter is queenless until requeened; requeening takes 25 days and caps recovery at the starting population | `manageBeesRequeue`, `createApiarySystem` | source-verified |
| **Split recovery defect** | `splitGate` blocks when `entry.lastSplitTick > ticks`, but no code writes `lastSplitTick`; `splitRecoveryUntilTick` is exported and never called. A colony can be split again immediately while it still satisfies the population/syrup gate. | `src/farmbench/engine/apiary-gates.ts#splitGate`, `#splitRecoveryUntilTick` | source-verified (HB-05, HB-07) |
| Derive helper | `deriveSplitReady` is exported and documented in `lat.md/livestock.md` as reaching observation, but has no caller; observation uses `splitGate`. | `src/farmbench/engine/bees.ts#deriveSplitReady` | source-verified (HB-07) |
| Observable | Observation publishes `splitReady`, `splitBlockers`, `winterRisk`, `varroaSeasonFactor`, `springSurvivors`, `winterLossAppliedYearIndex` | `observe-views` | source-verified |
| Durable | Split writes two invariants-checked colonies under one high-water mark; winter settlement stamps `winterLossAppliedYearIndex` once per colony-year | `manageBeesSplit`, `createApiarySystem` | source-verified |
| Horizon | 365 days contain establishment, 181 nectar days, 184 winter days, treatment (42 + 14) and requeening (25) | source-verified arithmetic | source-verified |

## Trace

The lifecycle is orderly and mostly complete: establish -> place -> treat -> harvest -> winter -> split/requeen -> winter loss. Timing matters because honey only accrues in nectar days, the winter ration only drains outside them, and the split gate refuses a split too late in the season (`day > 365 - recoveryDays`). The two defects are narrow: the recovery blocker is data that is never written, and the exported readiness helper is a second, uncalled implementation of the gate.

Population has one growth path (queen recovery after requeening, capped at 20,000) and otherwise only declines through mortality, so a colony is a depreciating asset between requeen events.

## Findings

- **HB-05 (Medium)** - split recovery gate is writable state that nothing writes.
- **HB-07 (Low)** - `deriveSplitReady` and `splitRecoveryUntilTick` are uncalled; the lat doc claims otherwise.
- **HB-13 (Low)** - the `springSurvivors <= 0` branch in `deriveWinterRisk` is unreachable while entries exist (the count is copied onto each survivor).
