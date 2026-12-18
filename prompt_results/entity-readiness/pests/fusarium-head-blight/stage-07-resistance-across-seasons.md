# Stage 7 — Resistance across seasons

**Verdict: fully functional.** Evidence: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP`, `RESISTANCE_UNDERDOSE_INCREMENT` exported in `application-constraints.ts` | source-verified |
| R | Sprays create work orders with `effectData.kind:'spray_field'` and mode-of-action tags | source-verified |
| X | `agronomy.ts#fieldMoaResistance` rebuilds from completed work orders and calls `resistanceFactorAfterSpray` | source-verified |
| F | Resistance lowers spray reset efficacy in `fieldPestQuality` (`floor + (ceiling-floor)×efficacy`) and blocks extreme same-mode bookings | source-verified |
| O | `scout_field` publishes `resistance`/`resistanceLimit`; `pestProfileDisclosure` publishes persisted same-mode resistance | source-verified |
| S | Derived from persisted work orders each tick and checked by `assertFieldChemicalState` | source-verified |

## Complete trace

- **Public tool/action and schema:** `spray_field` (mode tag from product via
  `sprayModeOfAction`), `scout_field` (resistance readout),
  `manage_workforce action=specialty` (spray_hand), `get_field_status`.
- **Registration/availability:** as stages 1/5; spray booked in `M/A/E`, scout in `*`.
- **Handler:** `field-work.ts#sprayThresholdBlock` uses
  `sprayResistanceDecision` to refuse extreme resistance with `SCOUT_REQUIRED`
  (`field-work-resistance.ts:32,96,171,186,201,262`); `scout_field` publishes
  `resistance` from `sprayResistanceDecision`.
- **Engine mutation:** `agronomy.ts#fieldMoaResistance:623-732` folds prior-year
  and current-year completed sprays in completion order; same-mode streak
  resets at year boundaries (`:640-644`), mechanical weed passes relieve
  pressure, and each spray applies
  `resistanceFactorAfterSpray(current, {underDosed, sameModeStreak, tankMixConflict})`.
  `fieldPestQuality:1076-1088` uses `efficacy = max(0.5, 1 − resistance)` and a
  lower floor under an outbreak; a drifted spray is capped at 0.6/0.9.
- **Scheduler/Night caller:** agronomy tick computes `fieldMoaResistance` for
  every field (`agronomy.ts:1713`) and `assertFieldChemicalState` re-derives it
  at invariant time (`state/invariants.ts:714`). `observe-alerts.ts:2555,4010`
  publish it on field decisions.
- **Persisted state/invariants:** resistance is derived, not stored, from work
  orders — it therefore survives tick, phase and year boundaries as long as the
  work-order history is retained; bounded 0..1.
- **Observation/alert:** `scout_field` `resistance`/`resistanceLimit` and
  `fieldDecisionProjection` (`observe-alerts.ts`) show resistance after a pass.
- **Ledger/NAV settlement:** none directly; resistance changes realized quality
  and therefore lot value at harvest (stage 6).

## Entity math check

`resistanceFactorAfterSpray` (`application-constraints.ts:1785-1806`):
`+0.15` under-dose, `+0.1 × (streak − 2 + 1)` from the same-mode trip
(`RESISTANCE_SAME_MODE_TRIP = 2`), `+0.05` tank-mix conflict, clamped 0..1.
`RESISTANCE_UNDERDOSE_INCREMENT = 0.15` matches the prompt. Repeated same-mode
fungicide passes on winter wheat/barley therefore persist a real penalty.

Boundary: `projectResistanceTrajectory` (`pests.ts:1294-1329`) uses the same
helper for a hypothetical multi-season projection but has **no production
caller** — it is correctly advisory and not credited as the penalty source.
`priorYearResistanceAdvisory` (`agronomy.ts:582-613`) reports an explicit
advisory reason when historical label/tank-mix metadata is absent.

No second-season run was executed, so persistence across an actual year
boundary is verified structurally (work-order history + year reset), not
runtime-probed.
