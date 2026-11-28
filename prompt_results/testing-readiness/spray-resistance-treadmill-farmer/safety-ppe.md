# Safety and PPE

Checks that missing PPE/certifications raise Night injury hazard and that buying PPE lowers it.

## Documented intent
- `lat.md/environmental-systems.md#Worker safety`: PPE and certification modify injury hazard.

## Current source
- `ppeHazardFactor` and `buyPPE` live in `engine/labour-compliance.ts:168,441`; `heatInjuryFactor` in `engine/safety-system.ts:73`; `evaluateWorkSafety`/`recordSafetyIncident` in `engine/safety.ts`. `[source-verified]`.
- Successful tool calls resolve owner exposure through `ownerExposureForTool` → `resolveOwnerExposure` at dispatch. `[source-verified]` (`runner/dispatcher.ts:1488–1497`).

## Finding
- **SR-4 (still open, Low):** the prompt/lat cross-links cite `engine/safety.ts#buyPPE`, `#ppeHazardFactor`, `#heatInjuryFactor` and `#createSafetySystem`, which no longer match current symbol locations. Documentation-only; no behavior change. `[source-verified]`.

## Resolved
- Earlier "PPE/certifications have no realised effect": **fixed** — exposure resolved at dispatch. `[source-verified]`.

## Verdict
Effect: **pass**. Citation hygiene: **minor gap**.
