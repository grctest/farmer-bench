# Stage 1 - Identity and registration

**Verdict: Fully functional** (with the premise correction that a windrow is not a storage kind).
**Evidence class: source-verified.** No runtime probe was performed.

## Question

What is a "compost windrow" as state, what bounds it, what prices turn and cure labour, and is it exposed from state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `manage_manure action=pile|turn|apply|status` (`src/farmbench/tools/registry/manure-storage.ts:85-286`). |
| Schema | Generated fallback (MNP-CMP-01). |
| Availability | No predicate; `M/A/E` for mutations. |
| Record | `CompostWindrowRecord { id, facilityId, builtYearIndex/Day, feedstockKg, turnCount, temperatureC, cured, lastTurnDay, feedstockSpeciesId, finishedKg, lostKg, labourHours, curedOnYearIndex/Day }` (`src/farmbench/engine/manure-storage.ts:125-147`). |
| Bounds | `MAX_COMPOST_WINDROWS = 12` (`:111`), enforced at build (`:883-885`) and by the invariant (`src/farmbench/engine/state/manure-invariants.ts:345`). |
| Process constants | `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55`, `COMPOST_TURN_LABOUR_HOURS = 1.5`, `COMPOST_CURE_LABOUR_HOURS = 2`, `COMPOST_LABOUR_CENTS_PER_HOUR = loadedWageCentsPerHour()` (`:101-109`). |
| Host facility | A windrow is created only from a registered storage facility's stored mass (`buildCompostPile` requires `facilityId`, `:861-906`). |
| Observation / alert | Status windrow rows (`turnCount`, `temperatureC`, `cured`), observation alerts `manure:cured`/`manure:turn_due`, `manureAlerts` (`:1168-1279`). |
| Ledger / NAV | No capital cost for a windrow; cure labour posts to `labor`; finished compost mass is not a NAV asset (it is applied through the amendment path). |
| Exact symbols | `CompostWindrowRecord`, `MAX_COMPOST_WINDROWS`, `COMPOST_*`. |

## Trace

1. The windrow is appended to `manureStorage.windrows` by `buildCompostPile` with documented shrink.
2. Turn and cure constants are read by the turn action and by the Night cure transition.
3. Status and alerts project the persisted records.

## What holds

- A bounded, typed record with a single owner (manure storage).
- Turn/cure labour constants are published and used.
- Readouts are state-derived.

## Gaps

- `MANURE_STORAGE_KINDS` does not contain `compost windrow`; the prompt premise is stale (MNP-CMP-05).
- The provider schema cannot express the action args (MNP-CMP-01).

## Finding links

MNP-CMP-01 (High), MNP-CMP-05 (Low).
