# Stage 3 — Equilibrium

Question: does weather move grain moisture toward equilibrium?

## Design intent

`lat.md/crops.md` / `lat.md/season-workflows.md` define equilibrium moisture as the aeration endpoint.

## What works (source-verified)

- `drying.ts#aerationEquilibriumMoisturePct` (`:642`) computes the equilibrium from air temperature/RH; `#aeratedMoisturePct` (`:660`) moves lot moisture toward it; `#aerateGrainLot` (`:1228-1280`) mutates moisture/quantity/grade and posts fan cost. Aeration only dries when ambient equilibrium is below bin moisture (prompt hint at `providers/prompt.ts:456`).

## What is broken / missing for an AI agent

- The equilibrium engine takes caller air (`:1221`, `:1225`). The `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` cap (`:270`) means wet lots need repeated calls with no published `hoursToTarget` (finding 4).

## How to fix

Attest air source in the helper and expose `hoursToTarget` in `aerateStorage` result data.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Equilibrium math is live (:644/:662); caller-supplied air (Medium) and the 24 h planning cap (Low) remain open.
