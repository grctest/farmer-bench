# Stage 8 — Evidence and settlement

Does information gathered through a visible info tool change a decision, not just post a notice?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Scouting record drives a treatment decision | `pestTreatmentDecision` in `src/farmbench/tools/registry/info-economy.ts:669-722` | source-verified |
| Scouting state appended to the field | `:731-742` | source-verified |
| Cash and owner hours debited | `:723-724` | source-verified |
| `get_info_network` is a read-only snapshot | `src/farmbench/tools/registry/observe.ts:1530-1534` | source-verified |
| Fixed-seed year probe | not run | not re-probed |

## Trace

- Tool/schema: info tools.
- Registration/availability: all phases.
- Handler: info snapshot / scouting.
- Engine mutation: scouting persists history and observation state.
- Scheduler/Night caller: no Night caller; later decisions read the record.
- Persisted state/invariants: `scoutingHistory`, field observation state, finance, labour hours.
- Observation/alert: scouting returns `record`, sensor/subscription multipliers and optional `treatment`.
- Ledger/NAV: cash debit reduces NAV by the cost.
- Source symbol: `src/farmbench/tools/registry/info-economy.ts#scout_field_visit`.
- Evidence class: source-verified.

## Result

Pass on source evidence: scouting is a real economic action that feeds a treatment decision, not a notice. The 365-day fixed-seed observation of the decision impact was not re-probed.
