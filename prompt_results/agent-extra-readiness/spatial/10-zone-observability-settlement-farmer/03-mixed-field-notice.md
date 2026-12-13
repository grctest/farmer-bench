# Stage 3 — Mixed-field notice

Question: drive `mixedFieldNotice`; does a mixed-field operation surface any skipped zone as a visible notice?

## What the source shows

- `mixedFieldNotice` (`src/farmbench/engine/zone-fanout.ts:155`) builds `MIXED_FIELD_USE_ZONE_TOOL` with a message that **head-lines every skipped zone and its code** (`skipped.length > 0 ? 'skipped ...' : ''`), and `headlineSkips` sorts failures first (`zone-fanout.ts:172-178`).
- It is attached by the plant tool when `scope.mode === 'whole'` and the field is heterogeneous **or** any line failed (`src/farmbench/tools/registry-work-order-planting.ts:2185-2189`), and by harvest under the same condition (`registry-work-order-harvest.ts:944-948`).
- It is only placed in the tool response `data.notices` (`registry-work-order-planting.ts:2237`, `registry-work-order-harvest.ts:969`). It is **not** written to `state.notices`, so it does not appear in later observations or the briefing; the observation notice pipeline (`src/farmbench/engine/observe-views.ts:4526`) never sees it.
- `MIXED_FIELD_USE_ZONE_TOOL` is also absent from `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:3800-3912`), so even if persisted it would be passive.
- For zone-scoped verbs (`scope.mode === 'zoned'`) no such notice is attached; a blocked zone returns an error instead (`registry-work-order-planting.ts:1898-1907`).

## Verdict

**Partial.** Skips are surfaced in the immediate tool response, which is good, but the record is ephemeral and invisible to later turns. An agent that re-reads state later cannot recover which zones were skipped from a whole-field order.
