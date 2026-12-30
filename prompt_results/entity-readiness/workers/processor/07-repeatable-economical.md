# Repeatable and economical — second cycle, arithmetic and verdict split

Covers the **Repeatable and economical** gate and the repeatability/economics half of section-3
**stage 8**. Evidence class: `source-verified`; no runtime probe was performed.

## Repeatability

- `send_to_processing` is stateless with respect to the processor beyond persisted
  `reputation`, `scheduled`, `processorSlotLedger` and `processorDeliveryUsage`; a second delivery
  on a later day re-reads the updated base score and creates a fresh `PROC-` scheduled row.
- Because `state.reputation` is carried across crop-year rollover with no reset, a second season
  starts with the previous season's standing; a second delivery therefore prices from that standing.
- A missed pickup reschedules the same row (+3 days) and is retried at Night; the same delivery can
  be retried. `get_processor_queue` reports remaining capacity, and the slot ledger blocks an
  over-capacity load before head is removed.
- **Not executed**: no fixed-seed 365-day run was run, so "terminal state without harness faults"
  and "second season works" are source-extrapolated, not runtime-probed.

## Economic arithmetic (source-derived, not a profitability verdict)

With `price = 0.95 + score/1000`, `terms = 0.90 + score/500`, default 50 and
`lag = max(1, round(14 / terms))`:

| Standing | Band | Price multiplier | Terms multiplier | Default pickup lag |
|---|---|---|---|---|
| 0..14 | blacklisted | 0.95 | 0.90 | 16 days (sale refused) |
| 15..34 | watch | 0.95..0.984 | 0.90..0.968 | 16..14 days |
| 35..64 | neutral | 0.985..1.014 | 0.97..1.028 | 14 days |
| 65..84 | good | 1.015..1.034 | 1.03..1.068 | 14..13 days |
| 85..100 | trusted | 1.035..1.05 | 1.07..1.10 | 13 days |

- Standing gain from a welfare-compliant delivery: `min(3, 1 + floor((welfare - 50)/20))` per
  call, independent of head count; a below-standard score cannot reach the write (gate rejects
  first). A pickup miss docks `min(6, 3 * misses)`.
- Because the gain is per call, 17 one-head deliveries at welfare ≥90 raise the standing from 50
  to 100 (the cap), while one 60-head delivery raises it by only 3. Combined with an unbounded
  number of `sell_product` calls each adding `recordSaleReputation` (+1 or +2), the trust band can
  be farmed cheaply. PR-M3.
- Processor standing has **no NAV value** (only neighbours and landlord are priced in
  `environmentalQualityBreakdown`), so the economic result is the realised sale price, pickup lag
  and access effect, not a balance-sheet mark.
- A processor standing below 15 blocks `send_to_processing` entirely (`BUYER_SUSPENDED`), so the
  price/terms floor is not actually realisable on that outlet; the 0.95/0.90 row is the block.
- **No generic reference profitability** is asserted here, and one seed or a reference run would
  not establish entity profitability.

## Technical support vs economics

- **Technical support: partially functional** (source-verified). The main loop works on the
  `send_to_processing` path; the other two processor outlets bypass standing, the per-id key is
  inert, and observation misdirects the agent. See [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: not established.** No fixed-seed 365-day run was executed. Source arithmetic
  shows bounded multipliers and a repeatable settlement loop, and identifies a cheap volumed-split
  standing farm (PR-M3), but it does not establish a positive or negative processor-entity return.

## Status

- **Repeatable and economical: partial by source trace.** Repeatable structure exists; economics
  are not runtime-probed; PR-M3 is an economic exploit on the standing scale.

