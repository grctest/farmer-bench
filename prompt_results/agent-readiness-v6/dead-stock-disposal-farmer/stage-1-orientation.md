# Stage 1 — Orientation

## Stage verdict: Partially functional

`get_herd_status`, `get_observation`, `get_waste_status` and `manage_predation action=status` disclose deaths, undisposed stock, severity, deadline clocks and enabling tools; the clock is empty for deaths not recorded in the movement ledger (now unconditional at Night).

## Scope

Verify deaths, undisposed stock, severity, deadline clocks and enabling tools are visible before charges accrue.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_herd_status` foundation `*`, `get_waste_status` operations `*`, `manage_predation` predation `*`, `get_observation` observe `*` | source-verified |
| Provider schema/fallback/aliases | `herdId`/`herd_id`, `collectionDay`, `action` admitted | source-verified |
| Dispatcher validation | read-only gets callable at night | source-verified |
| Handler | `manage_predation action=status` returns predation seam state; `get_waste_status` reads waste seam | source-verified |
| Engine mutation | none for reads | source-verified |
| Night caller | death movements appended unconditionally when head falls (livestock-tick.ts:1104-1116) | source-verified |
| Persisted state/invariants | `herd.movements`, `herd.care.recentTasks`, `extendedSystems.waste` under `assertPredationState`/`assertWasteState` | source-verified |
| Observation | `Observation.disposal` slice with `deathDay`, severity-derived `deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool` (observe-views.ts:569-600) | source-verified |
| Ledger/NAV/scoring | charges accrue later at Night or on the dispose action | source-verified |

## Positive path

An agent sees a death with a 24–72 h deadline, `daysSinceDeath`, and `enablingTool:'dispose'` before the late fine.

## Negative/guard path

No death movement yields an empty disposal slice; the v4 lead about care-gated death movements is closed in current source.

## Findings

- No stage-specific defect independently confirmed. DS-05/DS-B observability of inspection results is addressed at stage 6.

Source label: source-verified throughout. No runtime probe was run.
