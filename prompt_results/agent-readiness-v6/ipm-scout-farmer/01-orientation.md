# Stage 1 — Orientation

Tools: `get_field_status` (`tools/registry/observability.ts:458`), `get_observation` (`tools/registry/observe.ts:314`), `get_scouting_history` (`tools/registry/info-economy.ts:691`, order 81.5, phase `*`, domain `observe`).

| Gate element | Evidence (source-verified) |
|---|---|
| Tool/schema | get_field_status exposes infectionPressure null-or-value (:634,:648 observability.ts); get_scouting_history returns bounded records+summaries, optional cursor/limit pagination (:719-739 info-economy.ts) |
| Registration | All phase `*`; provider-visible via registry.ts#providerVisibleTools |
| Handler | Reads only; get_scouting_history reads `readInfo(state).scoutingHistory` (paid-visit store), **not** field.scoutingHistory written by free scout_field — see Finding M-40-1 note in findings |
| Mutation | None (reads) |
| Night caller | Observation rebuilt per round by provider loop (lat tools.md); `pestObservationAlerts` (pests.ts:634) and `pestIncidentAdvisory` feed alerts |
| Persisted state | field.scoutingHistory slice 12 (scout_field, field-work.ts:853-856); info.scoutingHistory slice 12/field (scouting.ts#appendScoutingRecord :269-284, SCOUTING_HISTORY_LIMIT=12) |
| Observation | buildObservation publishes fields/alerts/opportunities capped 8 (lat tools.md); pest alert message names `spray_field` enabling tool (pests.ts:690-696) |
| Ledger/NAV | n/a reads |
| file:symbol | observability.ts get_field_status; pests.ts#pestObservationAlerts, #pestIncidentAdvisory (:217) |
| Evidence class | source-verified |
| **Gate verdict** | **Partial** — pressure/crop stage/resistance visible, but the two history stores are not unified in get_scouting_history; sensor precision shown only via noiseMultiplier on scout responses, not in history summaries beyond latest precision (scouting.ts#summarizeScoutingHistory :304-326) |

Trace: TOOL_REGISTRY → availableToolsForState (phase `*` always) → validateToolArgs → handler read → observation projection. Rejection paths: unknown lot/field codes are specific (UNKNOWN_FIELD etc. in scout handlers). Bounded history prevents unbounded payload growth.
