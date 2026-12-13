# Stage 11 - Profit, invariants and repeatability

Question: reconcile a fixed-seed 365-day season through scouting, treatment cost and saved loss, repeat a second season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | loss/cost reach lot and ledger | `src/farmbench/engine/crop-completion-harvest.ts:1004-1028,1251-1263`; spray ledger | source-verified | pass |
| Invariants | `assertStateInvariants` covers stands, resistance, orders | `src/farmbench/engine/state/invariants.ts` (`:645` resistance) | source-verified | pass |
| Repeatable | resistance replays across years, rotation inoculum persists | `src/farmbench/engine/agronomy.ts:620-730`; `src/farmbench/engine/crop-zones.ts:1948-1963` | source-verified | pass structurally |
| Economical | fixed-seed reconciliation | not run | not runtime-probed | **not established** |

## Source arithmetic (seed-independent)

- At infection pressure 1, `diseaseSeverityYieldFactor(1, 0.18)` = 0.82 at harvest, and the daily quality path adds a further weighted loss (corn pest sensitivity 0.15). A severe season can therefore cost well over the 3,000 c/acre-labeled spray at 100,000 c/acre crop value.
- With the persisted-insect defect the harvest factor uses 0.25 instead of 0.18: at pressure 0.5, 0.875 instead of 0.91 - an extra 3.5% dock.
- Wetness, GDD and stage gate whether infection pressure is ever high; the seeded weather decides. One seed cannot establish profitability.

## Verdict

Technical support: **supported with defects**. Economic result: **not established**.
