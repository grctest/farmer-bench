# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 8,500,000¢ cash or 191,250¢/month lease, 42-day lead, T3 certification. |
| Operating cost | Diesel; attach/travel; service; repair; clamp protection; 8,500¢ lay-up. |
| Revenue channel | Co-op settlement for sugar and tare actually earned (`sugarBeetQuality` value factor and grade), with an unsigned 0.8× fallback. |
| Risk channel | Delay raises tare and lowers sugar; frost/rot in the clamp; full clamp blocks storage after the lift. |
| Persistence | Lot sugar/tare/clamp state, field stand, machine condition/hours/calibration across ticks and years. |
| Invariants | `assertStateInvariants` post-invoke; batch rollback. |
| Repeatability | One lift per stand; a second season is the repeat path. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

Net = beet settlement (tons × value factor × price, minus tare) − diesel −
wear/service/labour − clamp protection − capital or lease. Break-even acres =
`fixed cost ÷ margin per acre`. The source supplies the factors; a seeded run
supplies the weather, prices and yields.

## Assessment

The mechanics persist and a second season is the repeat path, but the brief
requires a fixed-seed year reconciliation and a second season. Neither was
executed, so economic viability is **not established**. Technical support is
established stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with recorded identity.
- Needs a second season to prove clamp and quality memory persist in practice.
