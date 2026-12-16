# Gate 6 — Observable and actionable (cover_mix)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `intercropAlerts` (`src/farmbench/engine/intercropping.ts:510`) surface termination and grazing state; `get_intercrop_status` reads it.
- `get_field_status`/`buildObservation` show the cover stand and biomass-related stage (`src/farmbench/engine/observe.ts`).
- Termination gating (`coverTerminationReady`, 478) discloses the minimum age before the action is allowed.
- The service credit is auditable beside profit in the score object (`serviceCreditCents` in `src/farmbench/engine/scoring.ts:1133-1153`), never as an advisory label.
- Enabling-tool hints resolve (`noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts`).

Gap: no seed-set-risk alert or clock exists for an unterminated cover, so the "termination deadline" warning the prompt expects is only the generic stand/age readout. Evidence: source-verified.
