# Stage 3 — Mixed-field notice

Question: does `mixedFieldNotice` surface any skipped zone as a visible notice?

## What works

- **source-verified** `zone-fanout.ts#mixedFieldNotice` (:148-162) filters `!line.ok`, headline-lists `zoneId(code)` for each skipped zone, and returns `{ code: 'MIXED_FIELD_USE_ZONE_TOOL', message }`.
- **source-verified** `headlineSkips` (:165-171) sorts skipped lines first, so the notice text never buries a skip.
- **source-verified** it is attached to the tool result for whole-field operations when the field is heterogeneous or any line failed: plant (`registry-work-order-planting.ts:2179-2185`), harvest (`registry-work-order-harvest.ts:940-946`), terminate (`registry-work-orders.ts:336`).

## Gaps

- The notice lives only in the tool response (`data.notices`), not in persisted `state.notices`, so it disappears from later observations.
- For zoned scope, a blocked line aborts with an error code instead of producing the notice, so the two scopes report differently.

## Fix

- Append the notice to `state.notices` (with a stable id) as well as the tool result.
