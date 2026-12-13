# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 2,600,000¢ cash or 58,500¢/month lease, 28-day lead, T2 certification. |
| Operating cost | 2200 lb/ac seed, 200 lb/ac N reference, diesel, attach/travel, calibration, service, repair, 8,500¢ lay-up. |
| Revenue channel | Potato stand (population × seedbed × timing × crusting) → yield potential → cure grade → harvest lot value. |
| Risk channel | Population error, cold soil, crusting/replant, stones at harvest. |
| Persistence | Stand population/quality, machine condition/hours/calibration across ticks and years. |
| Invariants | `assertStateInvariants` post-invoke; batch rollback. |
| Repeatability | One planting per stand; a second season is the repeat path. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

Net = potato lot value (yield × grade × price) − seed cost − N and other
inputs − diesel/wear/service/labour − capital or lease. Break-even acres =
`fixed cost ÷ margin per acre`. The source supplies the factors; a seeded run
supplies the weather, prices and yields.

## Assessment

The mechanics persist and a second season is the repeat path, but the brief
requires a fixed-seed year reconciliation and a second season. Neither was
executed, so economic viability is **not established**. Technical support is
established stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with recorded identity.
- Needs a second season to prove stand memory, calibration and service state
  persist in practice.
