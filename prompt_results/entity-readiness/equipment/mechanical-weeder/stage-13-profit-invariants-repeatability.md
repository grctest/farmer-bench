# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 900,000¢ cash or 20,250¢/month lease, zero-day lead (stage 2). |
| Operating cost | Diesel at delivered price; wear/service; repair; 8,500¢ lay-up per winter. |
| Revenue channel | Seedbank reduction (`mechanicalSeedbankAfter`) → yield factor `1 − 0.15 × seedbank` (`yield.ts:376`) and agronomy penalty (`agronomy.ts:1032`); avoided spray cost and resistance accrual. |
| Persistence | `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`, machine condition/hours persist across ticks and years. |
| Invariants | `assertStateInvariants` post-invoke; batch rollback. |
| Repeat pass | One pass multiplies the seedbank by at most ~0.5 (efficacy 1), so repeated passes have diminishing headroom and a rising same-mode resistance factor. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

Marginal benefit = `(seedbank before − after) × 0.15 × crop value per acre`
plus avoided chemical and resistance cost, minus diesel, wear/service, operator
hours and the capital or lease cost. Break-even acres = `capital ÷ (benefit per
acre − variable cost per acre)`. The source supplies every factor; a seeded run
supplies the weed loads, weather and prices.

## Assessment

The mechanics persist and the second pass is bounded, but the brief requires a
fixed-seed year reconciliation and a second season. Neither was executed (no
suite, no probe, no provider), so economic viability is **not established**.
Technical support is established stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with recorded identity to price weeding against the
  seedbank and yield actually changed.
- Needs a second season to prove seedbank, resistance, condition, hours and
  service memory persist in practice.
