# Stage 6 — Settlement

Are final moisture and heat damage reflected in delivered bushels and revenue?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | lot moisture/grade in readouts |
| Reachable | Yes | every grain outlet uses the shared grade gate |
| Executed | Yes | `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:964-1010`) |
| Effective | Yes | moisture bands set grade; heat stamp docks value |
| Observable | Yes | lot grade and value |
| Settled/durable | Yes | inventory quantity/value written (`drying.ts:486-499`, `storage.ts:956-981`) |
| Repeatable/economical | Yes | per lot |

## Trace

- Drying shrink: `quantity = round(qty*(100-m)/(100-target))` (`drying.ts:479`).
- Grade after drying: `grainGradeAfterDrying` (`drying.ts:491-497`).
- Heat dock: value × (1-heatShare), grade `heat_damaged` (`storage.ts:968-981`).
- Sale: `effectiveGradeForLot` applies the persisted grade/moisture/heat state at every outlet
  (`drying.ts:964-1010`).

## What works

Moisture and heat damage are written onto the lot and honoured by the single sale-grade gate, so they
reach delivered bushels and revenue rather than a display.

## What is broken or missing

None found for settlement.

## Source symbols

`src/farmbench/engine/drying.ts#effectiveGradeForLot`,
`src/farmbench/tools/registry/storage.ts:930-999`. Evidence class: source-verified.
