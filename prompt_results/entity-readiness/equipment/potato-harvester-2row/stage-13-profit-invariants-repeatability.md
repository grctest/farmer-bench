# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 6,800,000¢ cash or 153,000¢/month lease, 35-day lead, T2 certification. |
| Operating cost | Diesel; attach/travel; service; repair; stone-strike repairs; 8,500¢ lay-up. |
| Revenue channel | Potato lot value from yield × grade (cure, bruise ceiling, dockage) at sale. |
| Comparison channel | Custom-hire quotes exist for combining/spraying/hauling/tilling/planting/drilling, but **not** root lifting (HARV-01). |
| Persistence | Lot quality/bruise, machine condition/hours/calibration, field stone load across ticks and years. |
| Invariants | `assertStateInvariants` post-invoke; batch rollback. |
| Repeatability | One lift per stand; a second season is the repeat path. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

Net = potato lot value − diesel − wear/service/labour − stone-strike repair −
capital or lease, compared with the avoided custom-hire cost **if a quote
existed**. Break-even acres = `fixed cost ÷ margin per acre`. Without a potato
lift service, the hire side of the comparison is unavailable.

## Assessment

The mechanics persist and the second season is the repeat path, but the brief
requires a fixed-seed year reconciliation and a second season, plus a
buy-versus-hire comparison. None was executed, so economic viability is **not
established**. Technical support is established stage by stage in documents
1-12.

## Gaps

- Needs a fixed-seed run with recorded identity.
- Needs a potato-lift contractor service to make the hire comparison real
  (HARV-01).
- Needs a second season to prove stone/bruise memory and service state persist.
