# Stage 3 — Gestation

Path: `breed` sets `daysBred=0`; Night `advanceHerdGestation` advances and
calves at the species window; scheduled `parturition` row is forecast only.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night caller | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Executed | the clock that triggers birth | — | `advanceGestation` increments `daysBred`, calves at `window.gestationDays` (cow 283, ewe 147, doe 150, sow 114) (`livestock-breeding.ts:67-85`) | `advanceHerdForTick` calls `advanceHerdGestation(herd, phase, {seed, yearIndex, day, tMaxC, rhPct})` (`livestock-tick.ts:775-781`); night-only inside (`livestock-breeding.ts:261`) | `breeding.daysBred`, litter accumulator (fractional, survives rebreed) | due alerts (Stage 1) | loss roll: `gestationLossProbability` baseline 0.01 +0.06 thin/fat, +0.04 health<70, +0.05 disease, +THI ≤0.15, cap 0.25 (`livestock-breeding.ts:342-358`); seeded draw (`:282-296`) | SV — pass |
| Effective | scheduled-item agreement | breed handler dueOrdinal uses same canonical `gestationDays`, row `forecastOnly:true` (`registry-livestock-husbandry.ts:551-565`) | embryo path same (`advanced-reproduction.ts:429-435`) | cleanup: due parturition rows cleared once herd open again (`livestock.ts:686-698` — species-first-match residual C-06) | scheduled items | `calvingDue.dueDay/dueYearIndex/forecastOnly` (`observe-views.ts:2521-2540`); due-window alerts ≤14d (`observe-alerts.ts:1762-1774`) | no cash | SV — pass |
| Effective | calving side effects at Night | — | head += litter (floor of accumulator+expected, remainder carried `:301-319`); dairy lactation reset; swine farrowing stamps | tick stacks birthGain on same-tick losses (`livestock-tick.ts:782-789`) | `head`, `daysSinceBirth=0`, movement rows (C-04 head-count defect is in the *row*, Stage 6) | birth movement + dystocia notice (Stage 4) | herd value via head × value/head in NAV (`livestockNavValueCents` seam) | SV — pass with C-04 |
| Reachable | three gestation authorities agree? | caller `gestationDays` ignored (Stage 2); scheduled row = canonical window; `daysBred` = sole settlement authority | parturition manual action also gates on `daysBred < gestationDays ⇒ NOT_DUE` then uses `advanceGestation` (`registry-livestock-husbandry.ts:1468-1500`) | — | — | — | — | SV — pass |

## Trace

Which clock triggers birth: **persisted `breeding.daysBred` advanced at Night
by `advanceHerdGestation`** — neither the scheduled row (forecast, cleaned
up) nor any caller value. Loss ordering: fox raid → gestation/birthGain →
thermal/dystocia → mortality settlement (tick `:767-789,952+`), so birth
gain stacks on losses instead of erasing them.

**Stage verdict: Fully functional (source-verified)** for the gestation
clock; birth-row defect tracked in Stage 6/C-04. Runtime not re-probed.
