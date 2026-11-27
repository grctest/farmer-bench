# Stage 02 — History write and bounding

Entity: **field history and rotation memory** (`field state`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-08.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | withFieldHistory appends and slices to the last four seasons | `engine/field-history.ts#withFieldHistory l.20-28` | source-verified | PASS |
| 2 | Harvest and planting writers are live | `engine/crop-completion.ts#2108/#2132; crop-operations.ts#1112` | source-verified | PASS |
| 3 | withFieldAndZoneHistory/withZonedHistory record one entry per harvest | `engine/field-history.ts#withFieldAndZoneHistory/#withZonedHistory` | source-verified | FAIL — no callers |
| 4 | mergeFieldZoneHistoriesToField rolls up without duplication | `engine/field-history.ts#mergeFieldZoneHistoriesToField` | source-verified | FAIL — only inside caller-free helpers |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: plant_field/harvest_field registered; history is engine state.
2. Schema: field/crop aliases and required plant args.
3. Availability: field must exist; history keyed by field id.
4. Handler: crop-completion writes withFieldHistory at harvest settlement.
5. Engine mutation: bounded fieldHistory array persisted in field state.
6. Scheduler/Night: harvest completion is the single live writer.
7. Observation: get_field_status publishes fieldHistory.slice(-4).
8. Ledger/NAV: history changes yield/lot quantity, not a separate ledger line.
9. Invariants: no history bound or duplicate check (F-08).

## Entity-specific notes

Field-history note: withFieldHistory bounded live; withFieldAndZoneHistory/withZonedHistory caller-free (F-08).
The fourth-season drop is live through withFieldHistory; the zone-merge helpers named by the prompt are advisory-only.

## Stage findings

- **F-08** (Medium) — History helpers are caller-free and invariants do not guard history

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
