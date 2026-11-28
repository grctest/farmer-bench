# Stage 07 — Observation and alerts — freezing line

**Stage verdict:** Partially functional (source-verified)

Capacity/batches/spoilage and register price are observable, but age and days-to-expiry are not published in the alert or compact observation (VF2).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status payload | `tools/registry/value-added-processing.ts#get_value_added_status:98-130` | source-verified | PASS — lines, batches, profiles and finished lots with price/revenue hint. |
| Spoilage alert | `engine/observe-alerts.ts#valueAddedAlerts:1419-1432` | source-verified | PASS-ish — count and `get_value_added_status` enabling tool, no age (VF2). |
| Compact observation | `engine/observe.ts:2755 / #valueAddedObservation:1435-1445` | source-verified | PASS-ish — counts only (VF2). |
| Enabling tool mapping | `engine/observe-alerts.ts:2335` | source-verified | PASS — `value_added:` alerts map to `get_value_added_status`. |

## Complete trace

1. Public tool/action: `get_value_added_status` (read-only, no args) plus `buildObservation` whose tail includes `valueAdded`.
2. Registration/availability: status tool is phase `*` and ungated; observations are assembled in `observe-views.ts`/`observe.ts` for every farm.
3. Handler/engine mutation: none (read-only projections of `extendedSystems.valueAdded` and `inventory`).
4. Scheduler/Night: `advanceProcessingNight` creates the spoiled state the alerts read.
5. Persisted state/invariants: `batch.producedYearIndex/producedDay/shelfLifeDays/spoiled` are the only age truth; nothing is synthesized.
6. Observation/alert: disclosure includes counts, register price and the next enabling tool (`process_value_added_batch` on flower lots, `sell_direct` redirect on produce lines, `get_value_added_status` on spoilage). Missing `ageDays`/`daysToExpiry` is VF2.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
