# Stage 6: Observation and persistence — neighbour coffee

**Stage verdict: Fully functional.** The read is persisted with source, day and bounded advice, and staleness is observable.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Persisted read | `src/farmbench/tools/registry/info-advice.ts:499-511,577 / engine/info-state.ts#recordAdviceRead` | source-verified | `AdviceRead` with `sourceId`, `topic`, `value`, `errorBand`, `expiresAt` |
| Observation | `src/farmbench/engine/observe.ts:2490-2491 / observe-views.ts:1253 / observe-alerts.ts:1749-1766` | source-verified | retained reads and stale-read alert with enabling tool disclosed |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState:1191` | source-verified | bounded reads/keys/pending requests |

## Complete end-to-end trace

- Observation: `adviceSignalView` via `src/farmbench/engine/observe-views.ts:1253`, stale-read alert with enabling tool at `src/farmbench/engine/observe-alerts.ts:1749-1766`, retained reads at `src/farmbench/engine/observe.ts:2490-2491`; the no-source branch publishes every source profile (`:313-350`).
- Reads survive ticks through the absolute-day `infoNotExpired` predicate (`info-state.ts`).
- Invariants/settlement: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191`) called by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:174`) inside `runTick`; fee is in `postLedgerEntry` and flows to NAV via `scoreFarmRun`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
