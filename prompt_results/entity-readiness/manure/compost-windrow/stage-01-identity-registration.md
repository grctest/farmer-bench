# Stage 1 - Identity and registration

## Verdict: partially functional

Compost windrows are a real, bounded, persisted entity, but they are not a
`MANURE_STORAGE_KINDS` entry: a windrow is built from feedstock held by a pit,
lagoon or stockpile. The prompt's identity premise is partly wrong.

## Evidence matrix

| Gate | Tool/action | Registration / availability | Handler | Engine mutation | Persist / invariant | Observation | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_manure action:pile/turn/apply` | phase `M/A/E`; pile needs an existing facility | `manureStorageToolEntries` | `buildCompostPile`/`turnCompost`/`applyFinishedCompost` | `CompostWindrowRecord[]`; `MAX_COMPOST_WINDROWS = 12` | `manage_manure action:status` windrows | `registry/manure-storage.ts:215-278`; `manure-storage.ts:110-111,126-147` | source-verified |
| Reachable | `pile` | facility exists; `feedstockKg <= levelKg` and `<= herdManureKg`; owner hours | `buildCompostPile` | draws pool + facility, appends windrow | `RECORD_CAP_EXCEEDED` at 12 | turn-due alert | `manure-storage.ts:856-924` | source-verified |
| Mis-stated | kind table | `compost windrow` absent | `MANURE_STORAGE_KINDS` | only `pit`, `lagoon`, `stockpile` | n/a | n/a | `manure-storage.ts:89-93` | source-verified |

## Trace

- `MAX_COMPOST_WINDROWS = 12` bounds the collection (`manure-storage.ts:111`) and is re-checked by the mass invariant (`windrowFeedKg` reconciliation).
- Windrow ids use the cumulative feedstock ledger plus an active-record suffix (`manure-storage.ts:879-888`) to avoid reuse after application.
- The prompt's claim that `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` load `compost windrow` is false for all three; only the separate `CompostWindrowRecord` collection represents it -> CW-07.
- `manage_manure` is provider-visible and `get_mmp_status`/`get_waste_status` expose the surrounding compliance state.
