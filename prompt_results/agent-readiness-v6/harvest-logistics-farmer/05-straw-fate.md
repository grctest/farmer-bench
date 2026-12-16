# Stage 5 - Straw fate

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_harvest action=straw` registered |
| Reachable | Pass - field id |
| Executed | Pass (source) - field record written |
| Effective | **Fail** - no residue/nutrient/erosion/work-order consumer found (`V33-03`) |
| Observable/recoverable | Partial - projected in field observation |
| Settled/durable | Pass (source) - persists on field |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Setter writes `field.strawFate` | `src/farmbench/engine/harvest-logistics.ts#setStrawFate`; `src/farmbench/engine/state/field-state.ts:53` | SV |
| Only read is the field observation projection | `src/farmbench/engine/observe-views.ts:3423` | SV |
| Harvest residue calculation does not read straw fate | `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest` (grep: no `strawFate`) | SV |
| Residue and cover termination settle from tillage/cover state, not this seam | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | SV |

## Trace

- Tool: `manage_harvest action=straw` (M/A/E).
- Availability: field exists.
- Handler mutation: field record.
- Night: none.
- Persisted state: `strawFate` enum.
- Observation: field view.
- Ledger/NAV: none.
- Rejection/recovery: `UNKNOWN_FIELD`.

## Notes

The setting is reachable and durable but inert. It is an advisory seam, not residue accounting.
