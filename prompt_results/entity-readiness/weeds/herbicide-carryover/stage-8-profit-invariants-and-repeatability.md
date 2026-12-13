# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Invariant | 0..1 bound | `assertFieldChemicalState` | `src/farmbench/engine/state/invariants.ts` (629-650) |
| Tick durability | Invariants each tick | `runTick` -> `assertStateInvariants` | `src/farmbench/engine/tick.ts` (117); `invariants.ts` (121) |
| Ledger | Charges posted once | `weedCompletionCharges` dedupes by ledger tag | `src/farmbench/engine/agronomy.ts` (774-815) |
| Planting cost | Yield penalty at establishment | `plantingFitness x (1 - 0.15 x carryover)` | `src/farmbench/engine/crop-completion.ts` (830) |
| Harvest cost | Soil-memory yield penalty | `soilMemoryYieldFactor` `(1 - 0.10 x carryover)` | `src/farmbench/engine/yield.ts` (373-382) |
| Second season | Carries over | No reset | `agronomy.ts` (1543) |
| Fixed-seed 365-day run | **Not performed** | - | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Two penalties on one residue: at carryover 1.0 the combined factor is `0.85 x 0.9 = 0.765`, a 23.5% reduction; at 0.4 (the alert band) it is `0.94 x 0.96 = 0.902`, ~9.8%.
- On corn at 220 bu/ac x 460c = 101,200c/ac gross, the 0.4 band costs ~9,900c/ac; on soybean at 80,500c/ac gross, ~7,900c/ac. A herbicide pass costs 2,800c/ac, so the residue penalty can exceed the pass cost - but the pass also suppresses weeds, and the penalty decays over weeks.
- Whether a spray pays depends on the pressure it removes and the planting delay it imposes; the arithmetic above neither establishes nor refutes profitability.

## Trace

Carryover is a persisted liability-like state with no NAV entry; its effect is through planting eligibility and yield quality. Invariants run every tick and the value survives the year boundary. The 365-day economics and terminal state remain unproven because no run was performed.

## Findings

HC-01, HC-02 and HC-03 are the open items. No money-minting or invariant-breaking path was found.

### HC-03 - One residue, two multiplicative penalties (Low)

- Severity: Low (calibration/documentation). Evidence class: source-verified.
- Where: `src/farmbench/engine/crop-completion.ts` (830); `src/farmbench/engine/yield.ts` (377).
- Why: the same carryover reduces establishment fitness by 15% and harvest yield by 10% at 1.0; the docs describe a single soil-memory effect.
- Fix: either document both legs explicitly or consolidate into one penalty.
- Positive regression: a unit test pins the combined factor at carryover 0.5 (0.925 x 0.95 = 0.87875).
- Negative regression: carryover 0 leaves both factors exactly 1.

## Regression scenarios

- Positive: two seasons of heavy spraying -> carryover persists, gate and penalties shrink monotonically with decay.
- Negative: injected 1.5 or NaN throws in `assertFieldChemicalState`.
