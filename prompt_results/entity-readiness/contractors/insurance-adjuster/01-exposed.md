# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Adjuster service is explicit | `INSURANCE_ADJUSTER_SERVICE` with named adjuster Dale Ringwald, response band 1-7 days, `standingNeutral: true` (`src/farmbench/engine/insurance-engine.ts:71-90`) | source-verified |
| Appeal window and restore set | `INSURANCE_APPEAL_POLICY` (`insurance-engine.ts:158-183`) | source-verified |
| Tools are registered | expected tools `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_insurance_status` (`insurance-engine.ts:85-88`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: `INSURANCE_ADJUSTER_SERVICE` with named adjuster Dale Ringwald, response band 1-7 days, `standingNeutral: true` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
