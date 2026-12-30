# Stage 4 — Spatial and setback interaction

## Scope

`recordViolationReputation` (−12 severe, −4 otherwise) must follow a compliance breach, and the
spatial seams documented as regulatory (drift, water setback) must reach the regulator
counterparty where the design requires it. `regulator` is not a neighbour: it has no
`distance_km`/`bearing`/`sensitive_crop`/`water_body` fields. The spatial data that matters is the
field/neighbour geometry that produces compliance violations.

## Evidence matrix

| Gate | Tool / symbol | Detail | Evidence class | Result |
|---|---|---|---|---|
| Violation writer | `reputation.ts#recordViolationReputation` (277–300) | `hit = severe ? 12 : 4`, keyed reason `violation: <kind>`, `violations` counter increments for `violation:` reasons, `violationMarks` written | source-verified | pass |
| Filing breach → hit | `compliance.ts#sweepComplianceFilings` (489–495) | late/missing filing with penalty > 0 calls `recordViolationReputation(next, requirement.id, targetPenaltyCents >= penaltyCapCents)` | source-verified | pass |
| Audit breach → hit | `compliance.ts#auditComplianceFilings` (618) | snapshot mismatch calls `recordViolationReputation(next, 'application_records', true)` | source-verified | pass |
| Inspection breach → hit | `compliance-night.ts#inspectionLotteryNight` (14–110, 107) | caught violations call `recordViolationReputation(next, 'inspection', caught > 1)` | source-verified | pass |
| Spatial drift → violation | `spray-ticket-terms.ts#priceSprayStopBreach` (318) | a worked-through spray stop breach records `kind: 'spray_drift'` on the field | source-verified | pass |
| Spatial setback → violation | `water-rights.ts` irrigation settlement (1876–1900) | `fieldWaterSetbackCheck` breach only scales `deliveryFactor` (`efficacyFactor = 0.7`); no `recordViolation` call | source-verified | **fail (REG-10)** |
| Doc claim vs source | `lat.md/land-water.md:35` | claims a third repeat breach in a season “escalates through the neighbour-complaint path”; no repeat counter or complaint exists in `water-rights.ts` / `community.ts` for setback | source-verified | **fail (REG-10)** |
| Manure spatial → violation | `manure-storage.ts` (1053, 1060, 1089) | unknown setback distances or breach record `manure_runoff`; winter prohibition records `manure_window` | source-verified | pass |
| Overflow spatial → violation | `water-rights.ts:1849` | over-allocation records `irrigation_allocation` | source-verified | pass |
| Regulator is non-spatial | `reputation.ts:35` | no geometry fields on the counterparty; distance/bearing are neighbour concepts | source-verified | pass (N/A by design) |

## Complete trace

1. A spatial act is performed by a public tool (e.g. `spray_field`, `irrigate_field`,
   `apply_manure`).
2. The spatial gate:
   - `spray-ticket-terms.ts#priceSprayStopBreach` records a `spray_drift` violation on the field
     (`recordViolation`), and routes drift complaints to neighbours separately;
   - `manure-storage.ts` records `manure_runoff`/`manure_window` when setback/weather gates fail;
   - `water-rights.ts` records `irrigation_allocation` when the draw exceeds the permit, but the
     `fieldWaterSetbackCheck` breach only multiplies efficacy by 0.7 and does not record a
     violation.
3. `recordViolation` stores a `ComplianceViolation` with `inspected: false`
   (`compliance.ts:1122–1150`) — it does not change reputation by itself.
4. The Night inspection lottery (`inspectionLotteryNight`) draws a seeded probability
   (`DEFAULT_INSPECTION_PROBABILITY = 0.1`, `finance/night-context.ts:9`), escalated by 15% per
   prior caught offence of the same kind; a caught violation posts `INSPECTION_FINE_CENTS[kind]`
   (multiplied by `1 + 0.25 × repeat`) and calls `recordViolationReputation(next, 'inspection',
   caught > 1)`.
5. Filing deadlines call `recordViolationReputation` from the Night `sweepComplianceFilings`
   on the first charged night (severity from the penalty cap).
6. Score clamped and persisted (`adjustReputation`), then read by
   `regulatorComplianceFactor` into every priced buyer.

## Observations

- The severity flag is not derived from the violation kind: a single caught `certification_fraud`
  (fine 50,000c) gives `caught > 1 === false` → −4, not −12. Only multiple caught violations in
  one night, a capped filing penalty, or a failed annual audit gives the severe −12. This is a
  design artifact, not a separate finding.
- The spatial-to-regulator seam is indirect (lottery-triggered) for field conduct and direct for
  filing conduct. There is no public tool that directly records a compliance violation.

## Findings

- **REG-10 (Medium, new this pass):** documented water-setback escalation to a regulator-facing
  consequence is not implemented; a setback breach only discounts irrigation efficacy.
- **REG-01 (Medium, open):** after a violation is recorded, the standing view's next-tool hint
  does not lead to a real clearing action.

## Status

**Partial.** Drift, manure-runoff, over-allocation and filing violations reach the regulator
through the Night inspection/sweeper; the documented water-setback escalation does not.
Evidence class: `source-verified` only.
