# Stage 6: Suggestion vocabulary

Are reply suggestions drawn from a closed vocabulary, with no free-form hidden truth?

- Stage gate: Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Closed suggestion set | Pass | `CONSULT_SUGGESTIONS` (`engine/consultation.ts:170-178`) |
| Confident subset for concrete actions | Pass | `CONFIDENT_CONSULT_SUGGESTIONS` (`:185-190`) |
| Low confidence forces verification | Pass | `engine/consultation.ts:572-575` → `seek_second_opinion` |
| Type-restricted at the record | Pass | `suggestion?: ConsultSuggestion` (`:224`) |
| Enabling tool maps each suggestion | Pass | `consultEnablingTool` (`:1112-1128`) |

## Trace

- Tool/schema: status read.
- Registration/availability: `manage_consultation action=status`.
- Handler: resolution in `advanceConsultationNight`.
- Engine mutation: writes one enum member.
- Scheduler/Night caller: `finance-system.ts:196`.
- Persisted state/invariants: `assertConsultationState` validates the seam (documented at `lat.md/information-programs.md` §Professional consultations).
- Observation/alert: alert `suggestion` string.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/consultation.ts:170`
- Evidence class: source-verified

## What works

Only five enum values can be stored; the accountant branch overrides with a state-derived verdict; no free text enters `suggestion`.

## What is broken or missing for an AI agent

`consultEnablingTool` returns the literal `'none'` for `no_action` (`engine/consultation.ts:1123-1124`). That string is not a callable tool, so an alert can advertise a non-action. Tracked as [F06-03](findings-and-fixes.md#f06-03).
