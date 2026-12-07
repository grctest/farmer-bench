# Stages 1–2: Identity/state and live dynamics (herbicide carryover)

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 1 — Identity and state

Persisted per field as `herbicideCarryover?: number` (`src/farmbench/engine/state/field-state.ts:118`),
default `DEFAULT_HERBICIDE_CARRYOVER = 0`
(`src/farmbench/engine/application-constraints.ts:879`). Bounded 0..1 by
`assertFieldChemicalState` (`src/farmbench/engine/state/invariants.ts:624-642`).
Reads are state-derived: `get_field_status.weedRisk.carryover`
(`src/farmbench/tools/registry/observability.ts:407`, `444`), the carryover alert
(`observe-alerts.ts:2164-2178`) and the plant-back gate
(`tools/registry/field-work.ts:303-342`).

Accrual is state-driven, not caller-supplied: a spray adds
`(appliedRate / label.maxRate) * 0.25 + (underDosed ? 0.1 : 0)` capped at 1
(`src/farmbench/engine/crop-operations.ts:1103-1112`). Verdict: **fully functional**.

## Stage 2 — Dynamics and live callers

`decayHerbicideCarryover` (`src/farmbench/engine/soil.ts:1324-1340`) implements
`daily = min(0.5, 0.02 + organicMatterPct*0.006)` and
`current * (1 - daily)^days`, clamped 0..1, with finite/non-negative guards.

Live caller: the agronomy field loop calls it with the field's own
`soil.organicMatterPct` and `days: 1/4` (`src/farmbench/engine/agronomy.ts:1437-1441`)
and writes the result back (`agronomy.ts:1516`). This is a real engine path, not a
dead helper. The same tick also consumes carryover in the yield factor
(`agronomy.ts:1752-1761`).

Nuance: the call is not phase-gated at the call site (see the erosion debit which
checks `phase === 'night'` at `agronomy.ts:1472`), so "Night caller" is doc drift;
the fractional `days` keeps the daily decay rate correct (finding HC-03, Low).

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| State field | `FieldState.herbicideCarryover` (`field-state.ts:118`) | source-verified |
| Default | `DEFAULT_HERBICIDE_CARRYOVER = 0` (`application-constraints.ts:879`) | source-verified |
| Bounds | `assertFieldChemicalState` (`invariants.ts:624-642`) | source-verified |
| Accrual | `crop-operations.ts:1103-1112` | source-verified |
| Decay | `decayHerbicideCarryover` (`soil.ts:1324-1340`) | source-verified |
| Live writer | `agronomy.ts:1437-1441` → `:1516` | source-verified |
| Yield read | `soilMemoryYieldFactor` (`yield.ts:377`) → `agronomy.ts:1752` | source-verified |
