# Stage 3 - Method choice

Does `husbandry_task task=dispose` (`renderer|compost`) versus `manage_predation action=dispose` (`render|compost|bury`) record completion and clear the clock?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Both tool families are registered (`src/farmbench/tools/registry/animal-care.ts`; `src/farmbench/tools/registry/predation.ts#predationToolEntries`). |
| Reachable | Pass | Predation dispose needs a registered predation herd; husbandry dispose is herd-scoped. |
| Executed | Pass | Both handlers write the shared `dispose` care task through `pairedDisposalClear`/`recordCareTask` (`src/farmbench/engine/predation.ts:13,628`; `src/farmbench/engine/care.ts:725-752`). |
| Effective | Pass | One disposal clears exactly one death ordinal (`care.ts:721-743`), and the clock filters on `task === 'dispose'` (`livestock-husbandry.ts:1570-1573`). |
| Observable/recoverable | Pass | Disposal status is published; remaining deaths are recomputed. |
| Settled/durable | Pass | Care tasks persist on the herd.
| Repeatable | Pass | Several deaths require several disposal tasks. |

## Trace

- Public tool/action: `husbandry_task action=dispose method=renderer|compost`; `manage_predation action=dispose method=render|compost|bury`.
- Registration/availability: animal-care and predation entries.
- Handler: husbandry dispose handler; `chooseDisposalMethod` (`src/farmbench/engine/predation.ts:531`).
- Engine mutation: `care.recentTasks`, dead individual rows retired.
- Scheduler/Night caller: clock checked on Night compounding.
- Persisted state/invariants: `care.recentTasks`, movement history.
- Observation/alert: disposal slice.
- Ledger/NAV: disposal cost posts through the handler.
- Source symbols: `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `#chooseDisposalMethod`, `src/farmbench/engine/care.ts#pairedDisposalClear`.
- Evidence class: source-verified.

## Notes

The two vocabularies differ (`renderer` vs `render`) but converge on the shared `dispose` duty, so either path clears the clock. This confirms the prior DS-01 resolution and it is not re-reported as open.
