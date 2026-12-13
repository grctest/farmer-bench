# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Invariant | 0..1 bound | `assertFieldChemicalState` | `src/farmbench/engine/state/invariants.ts` (629-650) |
| Tick durability | Invariants each tick | `runTick` -> `assertStateInvariants` | `src/farmbench/engine/tick.ts` (117); `invariants.ts#assertStateInvariants` (121) |
| Ledger | Charges posted once | `weedCompletionCharges` dedupes by ledger tag | `src/farmbench/engine/agronomy.ts` (774-815) |
| Yield effect | Consumed by settlement | `soilMemoryYieldFactor` (max 15% at seedbank 1) and pest-quality penalty (max 20% of loss) | `agronomy.ts` (1032, 1686, 1786); `src/farmbench/engine/yield.ts` (373-382) |
| Second season | State carries over | No reset; same read paths | `agronomy.ts` (1543) |
| Fixed-seed 365-day run | **Not performed** | - | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Control costs: weeder 800c/ac, hoe 1,400c/ac, herbicide 2,800c/ac (`WEED_TOOL_ECONOMICS`).
- Yield exposure: `soilMemoryYieldFactor` loses at most 15% at seedbank 1.0 (`yield.ts` 376). On corn at 220 bu/ac x 460c = 101,200c/ac gross, the full band is ~15,180c/ac; on soybean at 70 bu x 1,150c = 80,500c/ac it is ~12,075c/ac. The pest-quality seam adds up to a 20% loss share (`agronomy.ts` 1032) on top.
- A weeder pass at 800c/ac is cheap relative to the band, but one pass at 0.5 x efficacy can only halve the seedbank (`mechanicalSeedbankAfter`), so the return is a fraction of the band; a single pass from 0.5 to 0.25 recovers roughly 0.75x of the 15% band = ~3.75% of gross (~3,800c/ac on corn) for 800c/ac in that illustrative case.
- These bounds ignore the actual pressure trajectory, timing, labour and the WS-01 control-law divergence, so they neither establish nor refute profitability.

## Trace

The seedbank is a persisted liability-like soil state with no NAV entry of its own; its economic effect is through yield and pest quality. Invariants run every tick and the value survives the year boundary. The 365-day economics and terminal state remain unproven because no run was performed.

## Findings

None beyond WS-01, WS-02 and WS-03. No money-minting or invariant-breaking path was found.

## Regression scenarios

- Positive: two consecutive seasons with the same unweeded field -> seedbank clamps at 1.0 and the yield factor stays at its floor, never negative.
- Negative: an out-of-band seedbank (1.2, NaN) throws in `assertFieldChemicalState`.
