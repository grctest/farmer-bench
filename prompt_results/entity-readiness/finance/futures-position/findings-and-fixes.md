# Findings and fixes — futures position

Re-derived from commit `04d291f4c`.

## FUT-A — Medium [source-verified] — count-based futures position ids can collide

- Where: `src/farmbench/tools/registry/markets.ts#buy_futures` (`FUT-<year>-<day>-<positions.length + 1>`).
- Why: closing a position shrinks the array, so a later open can reuse a live id; `close_position`, `deposit_futures_margin` and margin marks all resolve the first match by id.
- Fix: allocate from a persisted high-water sequence (mirror `nextOptionPositionSequence`) and reject an existing id.
- Positive regression: open → close → open produces three distinct ids and each position can be closed independently.
- Negative regression: a duplicate id is refused with a specific code.

## FUT-B — Medium [source-verified] — margin floor tied to processor standing

- Where: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` → `getReputationScore(state, COUNTERPARTY.processor)`.
- Why: a meat processor's standing changes futures margin; futures activity never builds broker standing.
- Fix: add a futures broker counterparty key and use it; document in `lat.md`.
- Positive regression: broker score 15 raises the floor versus neutral.
- Negative regression: a processor score change leaves the floor unchanged.

## FUT-C — Medium [source-verified] — margin-call deadline ignores the year

- Where: `src/farmbench/engine/market-system.ts` deadline check (`clock.day >= position.marginCallDeadlineDay`), `marginCallYearIndex` stored but unread.
- Why: a call in the last three days of a year can never liquidate that year, and the next year compares by day of year only.
- Fix: compare absolute ordinals. Positive regression: day-360 call liquidates on day 363. Negative regression: no early liquidation after the year boundary.

## Prompt notes

- FUT-01 (displayed floor missed the standing uplift) is resolved: the readout now calls `futuresMaintenanceFloorCents`.
- FUT-02 (cross-year expiry deadline) is present in `namedDeadlines` with absolute ordinals.
- FUT-03: underscore constants are aliases, confirmed; they are not a second authority.
