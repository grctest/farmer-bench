# Stage 01 — Identity and line profile — freezing line

**Stage verdict:** Fully functional (source-verified)

The entity is one exact entry in `PROCESSING_LINES`; `MAX_PROCESSING_LINES = 6` bounds owned records and `get_value_added_status` republishes the whole profile table.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exact profile values | `engine/value-added-processing.ts#PROCESSING_LINES:44-185` | source-verified | PASS — 5,600,000¢ capital, 300 kg/day, 0.97 yield, 180-day shelf life, 1,500¢/kg for `freezing`. |
| Line cap | `engine/value-added-processing.ts#MAX_PROCESSING_LINES:277` | source-verified | PASS — six owned lines maximum. |
| Provider-visible status | `tools/registry/value-added-processing.ts#valueAddedToolEntries:98-130` | source-verified | PASS — `profiles: PROCESSING_LINES` published read-only at phase `*`. |
| Input family | `engine/value-added-processing.ts#rawInputProductId:236-244 / #PROCESSING_LINES aliases` | source-verified | PASS — accepts produce + 9 crop aliases. |

## Complete trace

1. Public tool/action: `get_value_added_status` (`domain: field_work`, `phase: '*'`, `readOnly: true`, no required args; alias set is empty). Registration: `valueAddedToolEntries` order 146.2, folded into `TOOL_REGISTRY` (`tools/registry.ts:155`), provider-visible (`placeholder !== true`), schema generated from `fallbackInputSchema`. Availability: no `prerequisite`, not in `LIVESTOCK_ONLY_TOOLS`, so reachable in every phase on every farm.
2. Handler returns `{lines, batches, profiles: PROCESSING_LINES, finishedLots}`; no engine mutation (read-only).
3. Engine mutation: none. Scheduler/Night: none for identity. Persisted state: `state.extendedSystems.valueAdded.lines` holds installed structures; invariants on record caps are enforced at build time (`RECORD_CAP_EXCEEDED`).
4. Observation/alert: status is the identity surface; `valueAddedObservation` (`observe.ts:2755`) is a compact companion. Ledger/NAV: none for a read.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
