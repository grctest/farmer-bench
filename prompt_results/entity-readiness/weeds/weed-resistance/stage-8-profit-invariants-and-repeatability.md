# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Invariants | Derived factor bounded | `fieldMoaResistance` clamps through `resistanceFactorAfterSpray` 0..1; the persisted stamp is unvalidated (WR-02) | `src/farmbench/engine/application-constraints.ts` (1813-1825); `agronomy.ts` (620-730) |
| Tick durability | Invariants each tick | `runTick` -> `assertStateInvariants` | `src/farmbench/engine/tick.ts` (117); `state/invariants.ts` (121) |
| Ledger | Tool charges once | `weedCompletionCharges` dedupes by ledger tag | `agronomy.ts` (774-815) |
| Second season | Persists | Work-order-derived across years with a streak reset | `agronomy.ts` (530-566, 620-730) |
| Fixed-seed 365-day run | **Not performed** | - | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Tool costs: weeder 800c/ac, hoe 1,400c/ac, herbicide 2,800c/ac.
- Resistance reduces spray efficacy by at most 0.5 (the cap), on top of the pest-quality loss. At resistance 0.5 a spray is worth 75% of its clean efficacy (`Math.max(0.5, 1 - 0.5)` in the spray-efficacy branch) before other factors.
- Rotation is free in cash but may force a more expensive or less effective tool in a given stage; the economic optimum depends on the pressure trajectory and cannot be pinned down without a run.
- The 365-day economics therefore neither establish nor refute profitability.

## Trace

Resistance is derived state with no NAV entry; its effect is through spray efficacy and the hard gate. Invariants run every tick (except the stamp, WR-02). The 365-day economics and terminal state remain unproven because no run was performed.

## Findings

WR-01, WR-02 and WR-03 are the open items. No money-minting or invariant-breaking path was found in the derived factor.

## Regression scenarios

- Positive: two seasons of same-mode use -> factor rises, streak resets at the boundary, spray still settles at the capped efficacy.
- Negative: a rotated mode starts from its own stamp and the peak falls when a mechanical pass relieves it.
