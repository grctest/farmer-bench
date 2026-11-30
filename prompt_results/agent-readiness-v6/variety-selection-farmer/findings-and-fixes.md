# Findings and fixes — variety-selection farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### VS-01 — Medium — The tool accepts only crop/remainingGdd/frostRisk and rankVarieties has no field or destination parameter; the strategy's defining fit join has no …

**Finding (source-verified).** The tool accepts only crop/remainingGdd/frostRisk and rankVarieties has no field or destination parameter; the strategy's defining fit join has no persisted ranking decision. Applies to stage(s) 1,2.

**Fix.** Add optional fieldId and destination/crop-market arguments and pass field soilClass/compaction/stone and market price into rankVarietiesCanonical.

**Positive regression scenario (proposed).** A ranking for a droughty, high-stone field differs from the same crop on prime ground.

**Negative regression scenario (proposed).** A request without fieldId retains current crop-only behavior.

### VS-02 — Medium — plant_field description requires both machine_id and operator to activate; unlike spray_field there is no auto-bind fallback in …

**Finding (source-verified).** plant_field description requires both machine_id and operator to activate; unlike spray_field there is no auto-bind fallback in createPlantingWorkOrder, so an unattended farm cannot run a planting order. Applies to stage(s) 4.

**Fix.** Auto-bind an available qualified machine and operator as spray_field does and emit QUEUED with a named activation tool when binding cannot be satisfied.

**Positive regression scenario (proposed).** A planting order with no explicit operator but a qualified hired hand becomes QUEUED and activatable.

**Negative regression scenario (proposed).** A farm with no qualified hand leaves the order PROPOSED with the enabling tool named.

### VS-03 — Low — seedUnits is validated as a whole-number safe integer at order time but converted to acres via seedRateSeedsPerAcre only at completion; no order-time …

**Finding (source-verified).** seedUnits is validated as a whole-number safe integer at order time but converted to acres via seedRateSeedsPerAcre only at completion; no order-time check ties seedUnits to target acres and variety seed cost. Applies to stage(s) 3,4.

**Fix.** Validate seedUnits against seedRateSeedsPerAcre and varietySeedCostCentsPerAcre at order time in tools/registry/inputs.ts so short-fill and over-order fail before deposit.

**Positive regression scenario (proposed).** An order whose seedUnits do not cover target acres is rejected with a units reason.

**Negative regression scenario (proposed).** A correctly sized order debits the exact seed inventory units at completion.

### VS-04 — Low — refugeOrderGate now ignores caller-supplied acreage and reads persisted specialtyIdentity

**Finding (source-verified).** refugeOrderGate now ignores caller-supplied acreage and reads persisted specialtyIdentity.refugeAcres, but that seam is itself seeded from caller refuge arguments at order_input; stewardshipAudit(true) remains caller-independent, so no planted-stand evidence proves refuge was planted. Applies to stage(s) 5.

**Fix.** Require planted-stand or work-order evidence in seedOrderRefugeCheck/stewardshipAudit, or document the persisted-acreage seam as an attestation rather than verified planted refuge.

**Positive regression scenario (proposed).** An order claiming refuge with no planted refuge acres is refused.

**Negative regression scenario (proposed).** A verified planted refuge clears the specialty chain.

## Resolved since the prior audit

No prior finding was resolved in this re-run; every finding above remains open at current source.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Changed files: `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
