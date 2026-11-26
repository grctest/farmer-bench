# Stage 7 — Safety, PPE, injury, and illness

Verdict: **Partially functional**. Owner injury rolls from real worked hours, exposure and PPE; recovery is deterministic through `OWNER_RECOVERY_DAYS`/`OWNER_IMMOBILE_DAYS`, and blocked capabilities gate tools. Illness is gated behind a lifecycle seam that no opening or tool ever creates, so the illness branch is unreachable in a normal run.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `buy_ppe` / `get_labour_compliance_status` (schema `{action}`); `bin_entry`, `spray_field`, `harvest_field`, `manage_livestock` carry owner capability gates; `rest_until_fit` schema generated (`{action, ids}`). | `tools/registry/compliance.ts`; `tools/registry/delegation.ts`; `tools/registry/labor.ts:488-513`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | `rest_until_fit` available only while `isOwnerUnavailable`; PPE tools phase M/A/E. | `tools/registry/labor.ts:495-499` | source-verified |
| Handler | Dispatcher blocks `OWNER_CAPABILITY_TOOLS` when `blockedCapabilities` include the required capability; alternatives filtered to actually-available tools. | `runner/dispatcher.ts:1037-1071`; `engine/owner-exposure.ts:136-167` | source-verified |
| Engine mutation | Night injury roll writes `ownerInjury` seam with `severity`, `kind`, `cause`, `recoveryDaysRemaining`, `blockedCapabilities`; recovery decrements and clears; exposure events consumed. | `engine/labor-system.ts:288-386`, `:456`; `engine/wellbeing-system.ts:366-378`, `:387-399` | source-verified |
| Scheduler/Night caller | `runNightDomainPasses` → `advanceOwnerIllnessNight` first; `advanceOwnerWellbeingTick` injury roll uses `ownerInjuryProbability × exposure.multiplier × ppeHazardFactor`. | `engine/labor-system.ts:582-614`, `:316-367`; `engine/wellbeing-system.ts:199-217` | source-verified |
| Persisted state + invariants | `assertOwnerWorkState` bounds injury counters, severity 1..3, valid capabilities, exposure cap 20. | `engine/state/invariants-extra.ts:556-607` | source-verified |
| Observation / alert | `OWNER_INJURY`, `OWNER_SICK_PAY`, `WELLBEING_STATUS` notices; `get_owner_status` condition/capacity; blocked work orders emit `PAUSED_OWNER_INJURY` with activation recovery. | `engine/labor-system.ts:355-365`, `:413-453`; `engine/scheduler/index.ts:523-546` | source-verified |
| Ledger / NAV settlement | Sick pay posts `cash`/`other_income` once waiting period met; no owner wage; injury does not mint cash. | `engine/labor-system.ts:389-425` | source-verified |

## Roll path nuance

The prompt's named probe `labor-system.ts#rollInjury` (`:109-167`) only rolls injuries for hired `WorkerState` records. The owner roll is a separate inline block in `advanceOwnerWellbeingTick` (`:316-367`), driven by `ownerInjuryProbability`, `ownerExposureHazard` and `ppeHazardFactor`. It is live, but probe-target drift (FO-06, Low) could make an audit of `rollInjury` alone conclude incorrectly that the owner can never be injured.

## Illness reachability

`advanceOwnerIllnessNight` (`engine/owner-lifecycle.ts:177-307`) returns immediately when `state.extendedSystems.ownerLifecycle === undefined` (`:183-184`). Opening state never sets that seam (`engine/scenario.ts:514-523`), and no tool writes it (`plan_succession` at `tools/registry/operations.ts:553-608` only records a plan). Therefore severe-injury escalation, `recordOwnerIllness`, `retireOwner`, `recordOwnerDeath` and the `isOwnerUnavailable` `'ill'` branch cannot fire in a standard run (FO-04, High).

## Gate assessment

- **Exposed / Reachable / Executed / Effective / Observable / Settled** — pass for injury/PPE/exposure/recovery/settlement.
- **Effective** — fail for illness: unreachable.
- **Repeatable / economical** — not probed.

Findings: **FO-04** (High), **FO-06** (Low), **FO-07** (Low, exposure dedup by tool name collapses repeated same-tool hazards).
