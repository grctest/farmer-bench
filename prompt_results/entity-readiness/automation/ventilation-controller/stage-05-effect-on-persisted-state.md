# Stage 5 — Effect on persisted state (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Ventilation branch executes | `automation-effects.ts#applyAutomationEffect` (522–523) | source-verified |
| +0.5 health, capped at 100, confinement only | `#autoVentilation` (280–310), delta at 298 | source-verified |
| Effect idempotency and wear | `automation.ts#executeAutomationAsset` (119–142) | source-verified |

## Complete trace

- **Exposed/reachable:** `applyAutomationEffect(state,'ventilation_controller',clock,linkedId)` dispatches to `autoVentilation`; its only live caller is `executeAutomationAsset` from the Night rule/asset loop.
- **Executed/effective:** `scopedHerds` filters to `housing !== 'range'` and the exact `linkedId`; the effect maps those herds to `healthPct: Math.min(100, healthPct + 0.5)` — a real persisted inventory/herd mutation, not a message. Note emits `AUTOMATION_VENTILATION_DONE`.
- **Settled:** `executeAutomationAsset` appends a uniquely identified notice (`NOTICE-AUTO-EFFECT-<assetId>-<code>`) and, because the state changed, calls `useAutomationAsset` once.
- **Dependent reads:** herd `healthPct` is consumed by livestock health/welfare paths; the effect does not mint inventory or cash.
- **Evidence:** source-verified; runtime not probed. (The +0.5 figure is source-derived, not a proof that a seeded run reached the effect.)

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
