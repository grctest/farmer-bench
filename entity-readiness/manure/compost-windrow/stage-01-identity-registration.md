# Stage 01 — Identity and registration — compost windrow

Gate classification: **Exposed Pass; Reachable Partial; Effective Partial (F-06)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `MAX_COMPOST_WINDROWS = 12`, `MAX_MANURE_FACILITIES = 12` | `engine/manure-storage.ts:53-55` |
| source-verified: `CompostWindrowRecord` shape | `manure-storage.ts#CompostWindrowRecord:68-80` |
| source-verified/absent: no `compost windrow` in `MANURE_STORAGE_KINDS` | `manure-storage.ts:40-44` (`pit`, `lagoon`, `stockpile` only) |
| source-verified/absent: no `compost windrow` in `MANURE_PROFILE_BANDS` or `WASTE_DUTY_REGULATIONS` | `manure-application.ts:37-66`, `waste-system.ts:439-491` |
| source-verified/absent: `buildCompostPile`/`turnCompost` return `costCents:0` | `manure-storage.ts:621`, `:659` |
| source-verified: registration route via host facility | `tools/registry/manure-storage.ts:139-159` (`action:'pile'`) |
| committed-artifact: composting seam documented | `lat.md/environmental-systems.md#Manure storage and valorization:39-41` |

## Full implementation trace

Public tool/action: `manage_manure action:pile` (field_work, M/A/E) with `facilityId`, `feedstockKg`; aliases `facility_id`, `verb`.

Schema/registration: single `manage_manure` entry (`tools/registry/manure-storage.ts:26-197`), no separate windrow tool; uniqueness asserted at `registry.ts:452-462`.

Availability: requires a registered host facility with `levelKg ≥ feedstockKg`; windrow count < 12; no compost-specific certification.

Handler → engine mutation: `buildCompostPile` (`manure-storage.ts:574-623`) validates feedstock, appends a `CompostWindrowRecord` (`builtYearIndex`, `builtDay`, `feedstockKg` floored, `turnCount:0`, `temperatureC:38`, `cured:false`) and debits the host facility level; returns `costCents:0`.

Scheduler/Night: cure computed in `advanceManureStorageNight` (`manure-storage.ts:411-438`) called at `finance-system.ts:147`.

Observation/alert: `status` exposes `turnCount`, `temperatureC`, `cured`; `manureAlerts` emits `manure:cured:<id>` once cured.

Ledger/NAV/settlement: no posting at build or turn; windrows absent from `scoring.ts#navCore:722-743`.

Invariants: `assertManureStorageState` (`state/invariants-extra.ts:1100-1111`) checks windrow count ≤12, facility reference, positive feedstock, turn/temperature bounds.

Evidence class: source-verified; no runtime probe.

## Conclusion

Windrows are real, bounded records with a live creation handler, but the prompt's claim that `MANURE_STORAGE_KINDS`/`MANURE_PROFILE_BANDS` load a priced windrow with turn/cure labour is false in current source; both operations are zero-cost.
