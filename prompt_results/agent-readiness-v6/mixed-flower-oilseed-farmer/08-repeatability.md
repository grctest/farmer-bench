# Stage 8 - Repeatability

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Second flower cut cycle | source-verified | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Stand resets between non-final cuts; four cuts available |
| Oilseed harvest cycle | source-verified | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | Standard annual harvest |
| Year boundary | source-verified | `src/farmbench/engine/crop-zones.ts#assertFlowerCutRolloverReplay`; `src/farmbench/engine/field-history.ts#withFieldHistory` | Cut-cycle replay pinned; history bounded to four seasons |
| Invariants after Night and boundary | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | Runs every validated tick and persisted read |
| Terminal settlement | source-verified | `src/farmbench/engine/scoring.ts#bankruptcyReason` | Single failure gate |
| Fixed-seed 365-day terminal run | not established | - | No dispatcher probe was run |

## Trace

- Public tool/action + schema: `end_day`/`end_phase`, `plant_field`, `harvest_field`, sales.
- Registration/availability: core tools across phases.
- Handler: dispatcher clock transitions; crop handlers.
- Engine mutation: stand/cycle counters, history, ledger.
- Scheduler/Night: full Night pass each day.
- Persisted state/invariants: year-indexed counters, bounded history.
- Observation/alert: year recap, harvest summaries.
- Ledger/NAV: annual scoring.
- Repeatability: second season uses fresh stands.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes by design. Economical: **not verified**.

Stage verdict: technically repeatable in source terms; no run-level claim is made.
