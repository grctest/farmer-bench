# Stage 5 - Shelf life and packaging

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Per-line shelf life | source-verified | `PROCESSING_LINES[].shelfLifeDays` (bouquet 10, wreath 14, dried 365) | Persisted on the batch |
| Night applies one haircut | source-verified | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`; `#SHELF_LIFE_SPOILAGE_SHARE` | One write-down on expiry, cash-neutral `losses`/`inventory` |
| Owner-only farms run the pass | source-verified | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Shared night pass |
| Expiry notices | source-verified | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`, `#VALUE_ADDED_PENDING_EXPIRY_DAYS` | Warning window plus expiry |
| Graded postharvest life | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (7) | Separate dated life |
| Packaging is a boolean with a cost | source-verified | `src/farmbench/engine/value-added-processing.ts` (`packagingState: { packaged: true, costCents }`, lines 908/999); tool `packaged` flag (line 131) | VA-04: no flower-specific packaging state, only cost |
| Catalog price rows for processed flower goods | source-verified (absence) | `value-added-processing.ts` line 52 comment ("product catalog has no processed_* rows yet") | VA-06 reproduces |
| Dried shelf life spans the horizon | source-verified | `shelfLifeDays: 365` | A late dried batch cannot expire within a 365-day run; an early one can |

## Trace

- Public tool/action + schema: `process_value_added_batch` (`packaged`), `get_value_added_status`, `dispose_expired_finished_good`.
- Registration/availability: field_work.
- Handler: batch handler; Night pass.
- Engine mutation: batch shelf life, spoiled flag, packaging cost.
- Scheduler/Night: `advanceProcessingNight`.
- Persisted state/invariants: `assertValueAddedState` bounds batches and shelf life.
- Observation/alert: pending-expiry and expiry notices via `recordNightNotice`.
- Ledger/NAV: write-down once; packaging cost at batch time.
- Repeatability: disposal frees batch capacity without recycling ids.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes (one-time expiry). Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: functional; packaging is a cost flag rather than a live flower state (Medium), and dried shelf life exceeds most of the horizon (Low).
