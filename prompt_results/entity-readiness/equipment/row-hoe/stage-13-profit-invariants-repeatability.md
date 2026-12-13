# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 400,000¢ cash or 9,000¢/month lease, zero-day lead (stage 2). |
| Operating cost | Diesel; wear/service; repair; 8,500¢ lay-up per winter. |
| Revenue channel | Seedbank reduction → `1 − 0.15 × seedbank` yield factor (`yield.ts:376`) and the agronomy penalty (`agronomy.ts:1032`); avoided herbicide cost. |
| Risk channel | `sprayDamage` up to 0.5 and efficacy loss under late canopy / low skill (`application-constraints.ts:1053-1076`). |
| Persistence | `field.weedSeedbank`, `sprayDamage`, `weedResistance`, machine condition/hours across ticks and years. |
| Invariants | `assertStateInvariants` post-invoke; batch rollback. |
| Repeat pass | Efficacy is bounded (seedbank × ≥ 0.5 on a perfect pass) and same-mode resistance rises, so repeats diminish. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

Marginal benefit = `(seedbank before − after) × 0.15 × crop value per acre` plus
avoided chemical, minus diesel, wear/service, operator hours and capital/lease,
minus the expected injury loss. Break-even acres = `capital ÷ (benefit per acre
− variable cost per acre)`. A seeded run supplies the weed loads, weather and
prices.

## Assessment

The mechanics persist and the second pass is bounded, but the brief requires a
fixed-seed year reconciliation and a second season. Neither was executed, so
economic viability is **not established**. Technical support is established
stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with recorded identity.
- Needs a second season to prove weed, resistance, condition and service memory
  persist in practice.
