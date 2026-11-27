# Path 3 — diagnostic truth from persisted state

## Claim under test

Prompt §3.3: `runHealthDiagnostic` must report degraded coverage from persisted state.

## What the code does [SV]

- `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` reports `data.vaccineEfficacy` from `vaccineEfficacy(state)` (`:312`, `:326`) and `data.vaccineEffective` from the seeded roll (`:325`). Both flow into the envelope `data` at `:376-379`.
- `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` exposes `vaccineEfficacy: vaccineEfficacy(state)` in its status readout (`:13`, `:233`); `animal-care.ts` imports the same function from the herd-work barrel (`:32`) and supplies `vaccineColdChain.efficacy` into the disease input (`:727`).
- `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks:423` and `#healthProgrammeCoverage:462` drive observation alerts; `lat.md/livestock-systems.md#Preventive herd health` documents the readout.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104` validates state at tick boundaries, so a coverage claim without a persisted record cannot be written by these paths (the task status and the vaccination record are separate fields).

## Observed state changes / rejection codes / score effect

- A degraded cold chain is visible in the diagnostic envelope and in `get_herd_health_status`; no caller argument can overwrite the reported efficacy.
- No runtime session probe was run; the readout path is source-verified only.

## Bottom line

**Guarded** (source-verified).
