# Stage 7 - Observation and alerts

## Verdict: partially functional

Status tools and notices disclose due dates, penalties and enabling tools, but
`get_waste_status` requires a caller-supplied `collectionDay` and rejects a
`day` argument even though the Night sweep derives the day from state.

## Evidence matrix

| Surface | Payload | Enabling tool | Source | Evidence |
| --- | --- | --- | --- | --- |
| `get_waste_status` | due, day, lastCollection, nightSweep authority | `collect_waste` | `registry/operations.ts:67-146` | source-verified |
| `COLLECTION_MISSED` notice | last pickup + due day | `collect_waste` | `observe-alerts.ts:3362`; `waste-system.ts:470-488` | source-verified |
| `SPILL_PENALTY` / `COMMUNITY_COMPLAINT` | accrual, threshold, cap | `contain_spill` | `waste-system.ts:534-560` | source-verified |
| `NOTICE_FINE` / `WASTE_INSPECTION` | fine / standing | `get_waste_status` | `waste-system.ts:606-620,680-697` | source-verified |

## Trace

- `get_waste_status` rejects `day` ("day is read from current farm state") yet
  requires `collectionDay` from the caller (`registry/operations.ts:75-100`);
  the Night authority does not need it, so the requirement is friction and can
  make a valid state look undeterminable -> WD-05.
- The notice enabling-tool map is live for all waste codes.
