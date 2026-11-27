# Stage 6 — Profit

**Question:** does a fixed-seed 365-day year make inherent soil grading consequential regardless of management? **Verdict: partial — the NAV levers exist, but seed 1 is unprofitable and two grading effects never reach yield.**

## Design intent
`lat.md/scoring.md#NAV and outcomes` and `README.md` define dual-basis NAV and published profitability; `CHANGELOG.md` claims soil N/P/K/compaction/stone are priced into NAV with per-lens counterfactuals.

## What works
- `environmentalQualityBreakdown` prices compaction and stone per field and soil N/P/K into a signed NAV adjustment (`src/farmbench/engine/scoring.ts:285-328`); `scoreFarmRun` includes it (`:351-367`).
- A `compaction_stone` lens counterfactual proves careful (0 compaction/0 stone) NAV > control (0.9/3) (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13,60-66`).
- Class ceiling reaches settled yield and hence cash (`src/farmbench/engine/crop-completion.ts:577`; `src/farmbench/engine/yield.ts:17-33`). Seeds 2/3 are profitable in the reference year.

## What is broken for an AI agent
- **Seed 1 is unprofitable** (`docs/reference/scripted-year-baseline.json`: `profitCents: −470,673`, `profitable:false`), so the prompt's example seed cannot show a profitable grading-aware year.
- Wet-ground compaction uplift (stage 3) and stale-lime drag (stage 5) are inert, so the "inherent ceiling" is only partially expressed: class and stone are consequential, the other two are not.
- No `soil_class` counterfactual (the existing lens varies compaction/stone only), so the class ceiling's NAV effect is not proven in the reference artifact.

## How to fix
1. Publish at least one profitable fixed-seed baseline for this lens and enforce the profitability floor; add a `soil_class` counterfactual (A vs C).
2. Land stages 3 and 5 fixes so all four grading levers are consequential, then regenerate the counterfactual bands and the reference-year artifact.
