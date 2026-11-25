# Stage 2 — Deadlines

## Stage verdict: Partially functional

Severity-scaled 24–72 h deadlines and a late fine are live, but multiple deaths collapse to the latest ordinal, so one disposal clears earlier carcasses.

## Scope

Trace severity-scaled 24–72 hour deadlines, late fines and the difference between routine disposal and realism-gated compounding.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `husbandry_task task=dispose` animal-care `*`, `manage_predation action=dispose` predation `*` | source-verified |
| Provider schema/fallback/aliases | `disposalMethod`/`method`, `herdId`/`herd_id`, `task` admitted | source-verified |
| Dispatcher validation | method closed sets per tool (`renderer|compost` vs `render|compost|bury`) | source-verified |
| Handler | `husbandry_task` computes `disposalClock` from death/dispose ordinals and charges `LATE_DISPOSAL_FINE_CENTS` when late (animal-care.ts:369-449) | source-verified |
| Engine | `deadStockDeadlineHours` 24–72 h (waste-system.ts:167), `deadStockCompliance` (180), `disposalClock` (livestock-husbandry.ts:1002-1056), `LATE_DISPOSAL_FINE_CENTS=15,000` (995) | source-verified |
| Night caller | `staleDisposalClock` (livestock-husbandry.ts:1088-1117) drives compounding | source-verified |
| Persisted state/invariants | death movements and `dispose` care tasks; `assertLivestock` | source-verified |
| Observation | disposal slice with severity-derived deadline | source-verified |
| Ledger/NAV/scoring | late fine posts `losses`/`cash` and docks health 2 points | source-verified |

## Positive path

A prompt disposal inside the 24–72 h window returns `DISPOSAL_OK` with no fine; a late one returns `DISPOSAL_LATE` and posts the flat fine.

## Negative/guard path

With two deaths and only one later dispose ordinal, the clock treats both as cleared because `disposedAfter = disposeOrdinals.some(o >= latestDeath)`.

## Findings

- **DS-C (Medium):** replace the `Math.max(...deathOrdinals)` + `some(ordinal >= latestDeath)` logic in `src/farmbench/engine/livestock-husbandry.ts#disposalClock` and `#staleDisposalClock` with per-death pairing so each death requires its own later dispose ordinal before the clock clears.

Source label: source-verified throughout. No runtime probe was run.
