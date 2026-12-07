# Stage 6 — Settlement

Are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | grade shown by storage risk readout |
| Reachable | Yes | every grain outlet uses `effectiveGradeForLot` |
| Executed | Yes | grade caps at sale (`src/farmbench/engine/drying.ts:964-1010`) |
| Effective | Yes | `smoke_damaged` / `sample` / `heat_damaged` lower value retention |
| Observable | Yes | lot grade and value |
| Settled/durable | Yes | inventory quantity/value and sale proceeds |
| Repeatable/economical | Yes | per lot |

## Trace

- `effectiveGradeForLot` is documented as the single sale-grade gate shared by spot, elevator,
  direct and Night limit fills (`drying.ts:964-970`).
- Dust-fire overwrites `grade: 'smoke_damaged'` on the lot (`src/farmbench/engine/bin-entry.ts:374`).
- Wet-bin spoilage removes bushels in the Night shrink (`drying.ts:310-319`).
- Value retention by grade discounts revenue at sale.

## What works

The damage grades and the bushel losses are persisted on the lot and honoured by the shared sale gate,
so they reach delivered bushels and revenue rather than being display-only.

## What is broken or missing

None found for settlement.

## Source symbols

`src/farmbench/engine/drying.ts#effectiveGradeForLot`,
`src/farmbench/engine/bin-entry.ts#recordBinEntry`. Evidence class: source-verified.
