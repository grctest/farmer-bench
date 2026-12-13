# Stage 11 - Profit, invariants and repeatability

Question: reconcile a fixed-seed 365-day season through scouting, treatment cost and saved loss, repeat a second season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | loss/cost reach lot and ledger | `src/farmbench/engine/crop-completion-harvest.ts:1004-1028,1251-1286`; spray ledger | source-verified | pass |
| Invariants | `assertStateInvariants` covers stands, resistance, orders | `src/farmbench/engine/state/invariants.ts` (`:645` resistance) | source-verified | pass |
| Repeatable | resistance replays across years, rotation inoculum persists | `src/farmbench/engine/agronomy.ts:620-730`; `src/farmbench/engine/crop-zones.ts:1948-1963` | source-verified | pass structurally |
| Economical | fixed-seed reconciliation | not run | not runtime-probed | **not established** |

## Source arithmetic (seed-independent)

- `pestQualityFloor(white_mould)` is 0.78. Soybean pest sensitivity 0.22 gives up to `1 - 0.78^0.22 = 5.3%` season loss (~5,300 c/acre at 100,000) from the quality path alone, above the 2,800 c/acre-labeled spray.
- The harvest disease factor at infection pressure 1 is another 0.22 loss (0.78 factor), so a severe wet season can exceed 10% combined - but only while the stage is susceptible and the persisted pressure is non-zero at harvest.
- The last-value persistence and profile fallback (WLD-WM-M2/M3) can erase or misprice that harvest piece, so a reported net is unreliable.
- One seed cannot establish profitability.

## Verdict

Technical support: **supported with defects**. Economic result: **not established**.
