# Stage 11 - Profit, invariants and repeatability

Question: reconcile a fixed-seed 365-day season through scouting, treatment cost and saved loss, repeat a second season, and report support and economics separately.

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Settled | loss/cost reach lot and ledger | `src/farmbench/engine/crop-completion-harvest.ts:445-449,1251-1286`; spray ledger | source-verified | pass |
| Invariants | `assertStateInvariants` covers stands, resistance, orders | `src/farmbench/engine/state/invariants.ts` (`:645` resistance) | source-verified | pass |
| Repeatable | resistance replays across years, rotation persists | `src/farmbench/engine/agronomy.ts:620-730` | source-verified | pass structurally |
| Economical | fixed-seed reconciliation | not run | not runtime-probed | **not established** |

## Source arithmetic (seed-independent)

- Aphid live pressure ~0.33 at full share; `pestQualityFloor(soybean_aphid)` = 0.80 dominates the pressure-derived quality.
- Soybean pest sensitivity 0.22 (`src/farmbench/engine/phenology.ts:797`), so a full season at the floor costs at most `1 - 0.8^0.22 = 4.8%` (~4,800 c/acre at 100,000) - more than the 2,200 c/acre-labeled spray, so treatment is plausibly positive, but the actual season average and the shared disease channel decide it.
- The harvest `pestValueFactor` can add an unrelated penalty (WLD-SBA-M1), so any reported net is unreliable.
- One seed cannot establish profitability.

## Verdict

Technical support: **supported with defects**. Economic result: **not established**.
