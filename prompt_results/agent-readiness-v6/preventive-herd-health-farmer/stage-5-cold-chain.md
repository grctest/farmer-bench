# Stage 5 — Cold chain

## Stage verdict

Partially functional. Fridge excursions decay stored vaccine efficacy and alerts are published, but the fridge state only materializes once a herd-work session is booked, and no runtime replay of outage/recovery was executed (source-verified; runtime not re-probed).

## Scope

Trace `advanceHerdWorkNight`, `vaccineEfficacy`, `get_herd_status` and power status: outage warming, excursion thresholds, efficacy decay, first-use materialization, recovery after power returns and alert enabling tools.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_herd_work` in `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`; `get_herd_status` in `foundationToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `herdId`, `sessionId`, `kind` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `herdWorkToolEntries` session invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (:419-446), `#herdWorkFor` (:86-93), `#herdWorkAlerts` (:454); `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (efficacy = 1 − excursions×0.1). | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` invokes `advanceHerdWorkNight`; power status gates warming. | source-verified |
| Persisted state / invariants | `extendedSystems.herdWork.fridgeExcursions`; `assertStateInvariants`. | source-verified |
| Observation | `herdWorkAlerts`, `get_herd_status` fridge state. | source-verified |
| Ledger / NAV / scoring | Excursion-driven ineffective doses cost veterinary cash via diagnostic path. | source-verified |

## Positive path

With a booked session and power restored, `advanceHerdWorkNight` stops adding excursions, so stored efficacy no longer decays.

## Negative / guard path

A power outage adds a fridge excursion, dropping efficacy by 0.1; before any session is booked, `herdWorkFor` returns a synthetic zero-excursion fridge (PHH-8), so a pure programme farmer sees no cold-chain state.

## Citations

`src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (:419-446), `#herdWorkFor` (:86-93), `#herdWorkAlerts` (:454); `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.

## Stage findings

- **PHH-8 — Low — still-open:** fridge seam requires a booked session to materialize; see findings-and-fixes.md.
