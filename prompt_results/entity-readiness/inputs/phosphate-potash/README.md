# `fertilizer-p2o5` / `fertilizer-k2o` — FarmBench individual-entity readiness audit

Input under audit: `fertilizer-p2o5` (phosphate, P₂O₅ basis) and `fertilizer-k2o`
(potash, K₂O basis), catalog price. Prompt:
`prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`.

**Persona / evidence posture.** Fixed seed `1`; ruleset `realism_v1`; canonical
`standard` opening scenario; 365-day horizon (4 phases/day). This is a
source-first re-audit of today's `src/` and `lat.md/`; the prior report in this
folder was treated as a **historical lead only** and is overwritten here. No test
command, check chain, live model provider, or fixed-seed dispatcher probe was
run. Runtime behavior was **not re-probed**; a dispatcher path is never claimed
to succeed from source alone.

## Verdict

| Dimension | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — whole-field purchase → application → yield → NAV chain is source-live; zoned P/K settlement/observation, spreader fidelity and the runoff readout have real gaps. |
| Economic viability | **Not verifiable** — source shows a P/K → sufficiency → quality → yield effect chain, but no fixed-seed P/K careful-vs-control result and no runtime probe. Committed reference-year artifacts are unprofitable overall and contain no P/K response lens. |

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | fully functional |
| 2 | Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | fully functional |
| 3 | Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | partially functional |
| 4 | Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | partially functional |
| 5 | Enterprise interaction | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) | partially functional |
| 6 | Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | partially functional |
| 7 | Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | fully functional |
| 8 | Profit, invariants, repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings at a glance

| ID | Severity | One-line finding |
|---|---|---|
| PK-11 | High | Zoned P/K application consumes inventory but posts no fertilizer expense/ledger entry. |
| PK-12 | Medium | Zoned P/K lands in `field.zoneSoils`; public field/nutrient reads still show `field.soil`. |
| PK-13 | Medium | Worn-spreader metered rate is reported but never applied to soil; P/K under-application is invisible. |
| PK-1 | Medium | Runoff is debited only on "managed" fields while the field readout reports it for all fields. |
| PK-8 | Low | 300 lb/ac P/K max rate is enforced but not published in any readout. |
| PK-9 | Low | `fertilise_field` provider schema over-advertises 183 keys, many handler-irrelevant. |
| PK-7 | Low | No committed P/K response counterfactual; economics not evidenced. |

## Entity anchors (all source-verified)

- `src/farmbench/catalog/data/products/fertilizer.json` rows `fertilizer-p2o5`, `fertilizer-k2o`.
- `src/farmbench/engine/fertilizer.ts#isFertilizerProductId`, `#fertilizerNutrientApplication`, `#nitrogenRetentionForApplication`.
- `src/farmbench/engine/soil.ts#applyNutrients`, `#phosphorusPotassiumRunoffKgHa` (P 12 kg/ha, K 90 kg/ha), `#p2o5KgHaToElementalPKgHa`, `#k2oKgHaToElementalKKgHa`.
- `src/farmbench/tools/registry/inputs.ts#order_input`; `src/farmbench/tools/registry/field-work.ts#fertilise_field`.
- `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`; `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`.
