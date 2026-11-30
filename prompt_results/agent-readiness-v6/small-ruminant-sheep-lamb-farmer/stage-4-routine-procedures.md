# Stage 4 — Routine procedures

Direct `dehorn/castrate/tag_id/hoof_trim/dental` via `manage_livestock` and herd-work `schedule`/`trim` share state-derived qualification and bounded records; caller `skill` is ignored where required. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manageLivestockHusbandry`, `herdWorkToolEntries` |
| Reachable | Pass | cash, operator skill from state, species gates |
| Executed | Pass | `applyRoutineProcedure` / `runHoofTrimSession` write one bounded record |
| Effective | Pass | health/care effects posted; complications seeded from state |
| Observable | Pass | `careStatus`, herd-work status, due alerts |
| Settled/durable | Pass | bounded records persisted; Night pass advances sessions |
| Repeatable | Pass | duplicate/interval guards; no double procedure |

## Complete trace

- **Public tool / schema:** `manage_livestock action=dehorn|castrate|tag_id|hoof_trim|dental`, `manage_herd_work action=schedule|trim`.
- **Registration / predicate:** `tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `tools/registry/herd-work.ts`; `availableToolsForState` gates cash/capability.
- **Handler:** `engine/routine-husbandry.ts#routineOperatorSkill`, `#applyRoutineProcedure`, `#ROUTINE_PROCEDURES`; `engine/herd-work.ts#scheduleHerdWorkDay`, `#runHoofTrimSession`.
- **Engine mutation:** record appended with cost/withdrawal/complication from state; `recordCareTask` stamps care where applicable.
- **Scheduler / Night:** `advanceHerdWorkNight` (herd-work.ts) completes scheduled sessions.
- **Persisted state / invariants:** procedure records, care, ledger; `assertLivestock`.
- **Observation / alert:** procedure/alerts name enabling tools.
- **Ledger / NAV:** procedure cost debited once.
- **Source symbols:** `engine/routine-husbandry.ts#routineOperatorSkill/#applyRoutineProcedure/#ROUTINE_PROCEDURES`; `engine/herd-work.ts#runHoofTrimSession/#advanceHerdWorkNight`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
