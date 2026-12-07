# Stage 7 — Profit

Does a fixed-seed 365-day year reward hedging drought and heat and punish ignoring them, or are extreme regimes cosmetic?

Verdict: **Not verifiable without a runtime probe; source shows the extremes are consequential but unevenly calibrated.** Evidence class: source-verified; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | — |
| Registration/availability | Live | All effects on the nightly path. |
| Handler | Live | `agronomy.ts`, `bees.ts`, `weather.ts`. |
| Engine mutation | Live | Heat kill, yield loss, forage loss, dearth health. |
| Scheduler/Night caller | Live | 365-day tick. |
| Persisted state/invariants | Live | Failed stands, colony health. |
| Observation/alert | Live | Climate/heat outlook, forage index. |
| Ledger/NAV | Live | Lost harvest and colony value. |

## Source reasoning

- Ignoring heat at anthesis is punished: a single night above the crop threshold at flowering can zero a stand (`agronomy.ts:1902-1913`).
- Ignoring drought is punished mostly through colony health and the forage index, not the nectar multiplier (stage 3).
- Hedging (frost protection, feed, irrigation for crops) exists in adjacent systems but is outside this lens except where it changes nectar/pollination.

## Why not verifiable here

- A real answer needs a 365-day dispatcher run at seed 42 comparing a hedged vs unhedged policy. No runtime probe is authorized in this audit.
- The fixed setup was not executed; the calibration claims (e.g. the audit seed's peak tMax versus the 32 °C corn threshold) cannot be confirmed from source alone.
