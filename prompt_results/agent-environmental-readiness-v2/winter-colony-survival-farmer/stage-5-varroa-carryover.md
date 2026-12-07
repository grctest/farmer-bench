# Stage 5 - Varroa carryover

**Agent goal:** mite pressure entering winter compounds overwinter losses.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=treat`, `get_bee_treatment_guard` |
| Registration / availability | treat dispatched at `src/farmbench/tools/livestock/registry-livestock-bees.ts:211` |
| Handler | `manageBeesTreat` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:555`) |
| Engine mutation | seasonal mite growth in `updateColony`; health debit above the 0.5 gate; treatment knockdown and cumulative clearance |
| Scheduler / Night caller | apiary TickSystem (`src/farmbench/engine/bees.ts:1224`) |
| Persisted state / invariants | `miteLevel`, `miteTreatment`, `honeyWithdrawalUntilTick` |
| Observation / alert | mite alert with season percent (`src/farmbench/engine/bees.ts:883`); guard reports load and withdrawal |
| Ledger / NAV | treatment debits `chemical`, credits `inventory` |
| Source symbol | `src/farmbench/engine/bees.ts:1224` (seasonal growth), `src/farmbench/engine/calibrated-livestock.ts:466` (winter share) |
| Evidence class | source-verified |

## Trace

Mite growth is seasonal, not flat: `daily_mite_growth * varroaSeasonFactor(day, tMaxC) *
MITE_SEASONAL_GAIN / 4` (`src/farmbench/engine/bees.ts:1225`). `varroaSeasonFactor` is a Gaussian
peaked at day 190 with a 0.08 winter floor and a temperature term
(`src/farmbench/engine/apiary-quality.ts:93`).

Mite load enters winter loss as `0.25 * miteShare` in `winterLossFraction`
(`src/farmbench/engine/calibrated-livestock.ts:468`), and above the 0.5 health-debit gate it costs
0.5 health per tick (`src/farmbench/engine/bees.ts:443`). A treated, queenright, well-fed colony
sits closer to the calibrated loss floor. Treatment is effective but starts a 56-day withdrawal
(42 treatment + 14 post-treatment days, `src/farmbench/catalog/data/apiary/apiary.json:20`).

## Stage gates

- Exposed: yes.
- Reachable: yes, with a `mite-treatment` dose in inventory.
- Executed: yes.
- Effective: yes - mite load feeds health and winter loss.
- Observable/recoverable: guard plus alert.
- Settled/durable: persisted.
- Repeatable/economical: real dose cost and withdrawal.

**Verdict: fully functional** (alert seasonality and threshold consistency are in the mite lens).
