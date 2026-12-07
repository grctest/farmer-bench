# Stage 3 — Mixed-field notice

Drive `mixedFieldNotice`; does a mixed-field operation surface any skipped zone as a visible
notice?

**Verdict: Functional at booking, with a placement caveat.** `mixedFieldNotice` head-lines every
skipped zone with its code. It is attached to the tool response for whole-field operations on
heterogeneous fields.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `mixedFieldNotice` (`zone-fanout.ts:155-169`). |
| Reachable | Called from `registry-work-order-harvest.ts:952`, `registry-work-order-planting.ts:2158`,
  `registry-work-orders.ts:338, 1774, 2163`. |
| Executed | When `scope.mode === 'whole'` and the field is heterogeneous or any line skipped
  (`registry-work-order-harvest.ts:948-953`). |
| Effective | Message lists `zoneId(code)` for each skipped zone (`zone-fanout.ts:161-167`). |
| Observable | Returned as `data.notices` (`registry-work-order-harvest.ts:970`). |
| Settled | Not persisted as a `NoticeState`; lives only in the tool response (F10-04). |
| Repeatable | Pure. |

## Stage trace

- **Tool/schema:** whole-field plant/harvest/terminate.
- **Registration/availability:** field-work and work-order domains.
- **Handler:** `mixedFieldNotice` invoked by the booking handlers.
- **Engine mutation:** none by the notice itself.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** notice is response-only.
- **Observation/alert:** human-readable skip line.
- **Ledger/NAV:** none.
- **Source symbols:** `zone-fanout.ts#mixedFieldNotice`, `zone-fanout.ts#headlineSkips`.
- **Evidence class:** source-verified.
