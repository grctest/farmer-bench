# Stage 2 - Scouting

Free field walks versus paid scouting visits, and which path writes the
treatment advice consumed by the spray gate.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `scout_field` (`src/farmbench/tools/registry/field-work.ts:681`), `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:592`), `get_scouting_history` (`:756`). |
| Reachable | pass | Scouting needs a planted field; paid visit needs cash and owner hours. |
| Executed | pass | `createScoutingRecord` builds the record and `appendScoutingRecord` persists it. |
| Effective | pass | Noisy observation is persisted and read back by the spray gate. |
| Observable/recoverable | pass | Cost, owner hours, precision and error band are returned; history is bounded. |
| Settled/durable | pass | Records persist on `field.scoutingHistory`, capped at 12. |
| Repeatable/economical | partial | Fees are deterministic; whether scouting pays is unproven without runtime. |

## Trace

- Public tool/action and schema: `scout_field` (field work), `scout_field_visit focus=pest|weed|nutrient|moisture|stand` (info-economy).
- Registration/availability: provider-visible; paid visit gated by cash and owner hours in the info-economy handler.
- Handler: `src/farmbench/engine/scouting.ts#createScoutingRecord` (`:244`).
- Engine mutation: appends to `field.scoutingHistory` via `src/farmbench/engine/scouting.ts#appendScoutingRecord` (`:269`).
- Scheduler/Night caller: none; synchronous action.
- Persisted state/invariants: one record per visit, id non-empty (`:253`), 12-record cap (`:274`).
- Observation/alert: `scoutingObservation` publishes values, precision and an 80% band (`:182`).
- Ledger/NAV: cash debit for paid visits (`scoutingCostCents`, `:34`).
- Source symbol: `src/farmbench/engine/scouting.ts#scoutingTruth` (`:57`), `#scoutingCostCents` (`:34`), `#scoutingOwnerHours` (`:42`).
- Evidence class: source-verified.

## Notes

For `focus=pest|weed`, truth reads `pestPressureComponents` and, for disease,
prefers the persisted `stand.infectionPressure` when present
(`src/farmbench/engine/scouting.ts:81-96`). Noise is focus-specific
(`ERROR_PROFILES`, `:148`) drawn on the `advice` stream keyed by
`field:focus` (`:202-224`). The spray gate (`sprayThresholdBlock`) matches the
scout focus to the spray guild and requires freshness within 45 days
(`src/farmbench/tools/registry/field-work-resistance.ts:12`, `:120-219`).
