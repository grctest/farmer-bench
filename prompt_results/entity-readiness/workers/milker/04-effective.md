# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Parlour hours are state-derived | `PARLOR_HOURS_PER_40_COWS = 2.5` and `(cows * 2.5 * milkingsPerDay) / 40` (`src/farmbench/engine/machinery.ts:386-399`) | source-verified |
| Capacity counts hands | `capacityResourcesForState` crew `1 + employed` | source-verified |
| Multi-milking fatigue accumulates | same daily seam via `withinOperatorDailyShiftCap` (`labor.ts:562-581`) | source-verified |

## Trace

- Tool: collect/milking order
- Handler: dairy operations
- Mutation: milk lot, worker hours
- Symbols: `PARLOR_HOURS_PER_40_COWS`
- Class: source-verified

## Assessment

Pass: hours scale with herd size and cadence.
