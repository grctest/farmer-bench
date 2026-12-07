# Stage 4: Information output

Does `scoutingObservation` produce a result the agent can act on rather than a notice?

- Stage gate: Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Noisy per-analyte values produced | Pass | `scouting.ts:182-241` `scoutingObservation` |
| Error band published | Pass | `scouting.ts:232` `errorBand[key] = sd * 1.2816` |
| Precision published | Pass | `scouting.ts:238` |
| Hidden truth not stored | Pass | `ScoutingObservation` (`info-state.ts:62-70`) has values/precision/band only |
| Economic treatment decision attached | Pass | `info-economy.ts:669-722` calls `pestTreatmentDecision` |
| Reaches a live spray gate | Pass | `field-work.ts:400` calls `sprayThresholdBlock`, which reads `field.scoutingHistory` (`field-work-resistance.ts:120-160`) |
| History bounded | Pass | `SCOUTING_HISTORY_LIMIT = 12` (`scouting.ts:31`, `:269-284`) |

## Trace

- Tool/schema: `scout_field_visit`.
- Registration/availability: order 81.
- Handler: `info-economy.ts:598-750`.
- Engine mutation: appends `scoutingHistory` (info seam and field seam).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: 12 per field.
- Observation/alert: `get_scouting_history` (`info-economy.ts:756`) and field observation.
- Ledger/NAV: cash debit at purchase.
- Source symbol: `src/farmbench/engine/scouting.ts:182`
- Evidence class: source-verified

## What works

Scouting returns actionable, uncertainty-quantified values, not a notice, and the field-level record is consumed by a spray gate that requires a fresh matching read.

## What is broken or missing for an AI agent

Nothing at this stage. (The `treatment` block is only attached for pest/weed focuses, which is correct because the spray gate matches those guilds.)
