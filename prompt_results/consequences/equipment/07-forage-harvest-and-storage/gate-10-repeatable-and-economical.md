# Gate 10 — Repeatable and economical

**Gate verdict: PARTIAL.** The forage loop terminates and guards fail closed; the baler-calibration bug and unreachable cleanup/recovery are economic leaks.

## Repeatability (source-derived)

- Windrows cure to ready or are baled as salvage; lots deplete or are sold; tests resolve after 3 days.
- Guard paths fail closed: unknown field/product, no stand, already cut this year, record caps, wet baling, storage full (with next storage suggestion), tests cap, insufficient funds, bale block (requeue + cost reversal).
- No unbounded loop found in curing, storage or feed-cover paths.

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening forage equipment | none owned; baler 3,500,000c, cutter 1,200,000c, mulcher 1,200,000c, roller 700,000c | catalog |
| Hay base price | 18 c/kg, discounted by quality/moisture/salvage/timing | [[src/farmbench/engine/forage.ts]] |
| Storage | barn free; bag 2c/kg; bunker 1c/kg | forage-constants |
| Test | 4,500c; RFV factor 0.6–1.2 | forage |
| Wet bale | sale-blocked; no drying recovery | forage, markets |
| Baler calibration | 6% loss applied even when calibrated (P7-01) | forage |
| Emergency feed | purchased automatically without a cash check (P7-03) | forage |

Support cost is separate from economic result. The economic result is mixed: timely cutting/baling is profitable; wet bales and miscalibrated settlement lose value.

## Evidence

Source-verified. Second-season execution: **not re-probed**.
