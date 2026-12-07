# Stage 3 — Compliance gate

`deadStockCompliance`: does non-compliance mutate state or only log a notice?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Compliance predicate | `waste-system.ts#deadStockCompliance` (349-357) | source-verified | Works |
| Night duty charge | waste-system.ts:635-679 (`chargeWasteDuty`) | source-verified | Mutates cash |
| Overdue notice | predation.ts:789-822 (`DEAD_STOCK_OVERDUE`) | source-verified | Notice only (plus above) |
| Disposal compounding | `livestock-husbandry.ts#staleDisposalClock` (1562-1594), constants 1530-1542 | source-verified | Mutates cash/outbreak |
| Late-disposal fine | `livestock-husbandry.ts` `DISPOSAL_LATE` (1507-1513) | source-verified | Mutates |

## Trace

Non-compliance is not just a log. The Night waste inspection adds a `dead_stock` missed duty and charges the published duty cost once per due day; stale disposal additionally compounds a geometrically growing charge (`1_500 * 1.5^daysLate`, capped 30,000) with an enteric outbreak seed and neighbour-standing loss.

## Agent view

- **Works:** missing the deadline has real financial and disease consequences.
- **Broken:** the notice and the charge use different severity (stage 2), so the announced window and the charged window can disagree.
- **Fix:** see F47-2.
