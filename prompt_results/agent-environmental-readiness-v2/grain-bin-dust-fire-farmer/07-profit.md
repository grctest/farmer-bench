# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward cooling and drying and punish hot bins, or are scores
cosmetic?

## Probe design

`probes/probe-profit.seed1.ts` (seed 1, days 1–365, 1,000 bu corn starting **22% moisture**
at 30 °C, stored in a 20,000 bu bin, 72-h wet clock) runs the real storage Night pass
(`createMarketSystem(catalog.grainHandling)` via `runTick`) for every day and settles the
remaining lot through `sell_spot` at day 365. Four policies:

| Policy | Action |
|---|---|
| `hot-bin` | no cooling or drying; wet clock advances all year |
| `dry-at-harvest` | `manage_storage action=dry` to 15% on day 1 (the real wet lot) |
| `dry-no-wet-clock` | identical but with no wet-holding clock (isolates the intended drying economics) |
| `weather-aeration` | `manage_storage action=aerate` on every day the equilibrium is below lot moisture − 0.5 |

Output: `probes/probe-profit.seed1.out`.

## Results (seed 1)

| Policy | Action outcomes | End moisture | End bushels | Sale | Net after spend |
|---|---|---|---|---|---|
| `hot-bin` | 0 calls | 22% | 21 | 2,079c | **2,079c** |
| `dry-at-harvest` | 1 × `VALIDATION_ERROR` | 22% | 21 | 2,079c | **2,079c** |
| `dry-no-wet-clock` | 1 × `OK` (spend 76,119c) | 15% | 553 | 106,463c | **30,344c** |
| `weather-aeration` | 3 × `OK`, 109 × `VALIDATION_ERROR` (spend 8,640c) | 15.2% | 21 | 3,234c | **−5,406c** |

- **The punishment is real.** Leaving a 22% lot in a hot bin for 365 days burns 97.9% of the
  grain (`1000 → 21` bu) and settles at 2,079c, a `sample`-grade fire-sale.
- **The reward is real in intent.** When the wet clock is absent, drying to 15% is worth
  **+28,265c** net over the hot bin (553 bu × ~sample-grade price, minus 76,119c drying spend)
  and the lot does not spoil down to nothing. That is a meaningful economic incentive.
- **The reward is unreachable for a real wet lot.** `dry-at-harvest` on the actual wet lot
  fails on the first call with `VALIDATION_ERROR / INVARIANT_VIOLATION` (`clearWetClockIfDry`
  writes `undefined`), so the season exactly matches the hot bin.
- **Aeration is also blocked at the finish line.** It lowered moisture from 22% to 15.2% over
  three successful fan runs, then failed 109 times when it tried to clear the wet clock. It
  spent 8,640c and still ended at 21 bu (net −5,406c vs the do-nothing 2,079c).

## Additional evidence

- `probes/probe-spoilage-mycotoxin.seed1.ts` shows the 15-night flame: a 22% lot spoils from
  1,000 to 634 bu (36.6%) while the 14% control loses 1.5%. So the "punish hot bins" arm is
  not cosmetic; it is the fix that is missing.
- `probes/probe-settlement.seed1.ts` shows a sound 1,000 bu lot settles 458,850c vs 197,358c
  for a 15-night-spoiled, smoke-damaged lot.

## Verdict for this stage

**The profit gradient is real, but the agent cannot capture it.** Cooling/drying would pay
about 28,265c on this lot-year; in the current tree the remedy crashes for every lot that
needs it, so a fixed-seed 365-day run punishes hot bins and cannot reward a correct
mitigation. Fixing `clearWetClockIfDry` (finding F-01) is the single change that makes this
stage pass.

