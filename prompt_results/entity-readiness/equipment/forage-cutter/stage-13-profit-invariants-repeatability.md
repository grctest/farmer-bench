# Stage 13: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only; no fixed-seed 365-day run executed).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Acquisition | 1,200,000¢ cash or 27,000¢/month lease, seven-day lead. |
| Operating cost | Diesel; wear/service; repair; 8,500¢ lay-up per winter. |
| Revenue channel | Bale lots priced from windrow quality, moisture and `foragePriceFactor` (1.08 early cut, rain 0.85); cover termination residue/N credit. |
| Risk channel | Rain hits, wet baling refusal, storage-full block, crop-scope refusal. |
| Persistence | Forage lots/windrows, field cut-year stamp, intercrop termination, machine condition/hours. |
| Invariants | `assertStateInvariants` post-invoke; batch rollback. |
| Repeatability | One cut per field per year (`NO_FORAGE_STAND` on repeat), so a second season is the repeat path. |
| Evidence class | source-verified paths only; **no runtime or economic evidence**. |

## Source-derived decision identity (no numbers asserted)

Net = bale value (`kg × 18¢ × quality × moisture × premium × salvage`) −
(diesel + wear/service + labour + capital/lease + the cost of an unbaled
windrow). Break-even acres = `fixed cost ÷ margin per acre`. A seeded run
supplies the yields, weather and prices.

## Assessment

The mechanics persist and the second season is the repeat path, but the brief
requires a fixed-seed year reconciliation and a second season. Neither was
executed, so economic viability is **not established**. Technical support is
established stage by stage in documents 1-12.

## Gaps

- Needs a fixed-seed run with recorded identity.
- Needs a second season to prove cut memory, forage quality and service state
  persist in practice.
