# Findings and fixes — worker-safety and PPE farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### WSP-7 — Low — No safety/PPE entry in the opportunity catalog, so no enabling opportunity points the agent at certification or PPE levers

**Finding (source-verified).** No safety/PPE entry in the opportunity catalog, so no enabling opportunity points the agent at certification or PPE levers. Applies to stage(s) 1,7.

**Fix.** Add an opportunity whose prerequisites are an uncertified operator or zero PPE stock, naming `train_worker`/`buy_ppe` with a state-derived relevance score.

**Positive regression scenario (proposed).** Observation lists a safety opportunity before a known high-heat window.

**Negative regression scenario (proposed).** The opportunity slice never mentions safety even with zero PPE stock.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **WSP-5 — no fixed-seed safety lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,77 declares v6-worker-safety-ppe-farmer; spread at runner/lifecycle-drivers-environmental.ts:1746.
- **WSP-8 — owner-wellbeing Night wrapper — resolved (source-verified).** Closed by: engine/labor-system.ts#advanceOwnerWellbeingTick wraps engine/wellbeing-system.ts#advanceOwnerWellbeing with live Night callers.
- **WSP-2 — safety-inspection registrations — resolved (source-verified).** Closed by: tools/registry/labor.ts registers schedule_safety_inspection/complete_safety_inspection.
- **WSP-4 — rollInjury folds PPE/certification — resolved (source-verified).** Closed by: engine/safety.ts#rollInjury + #SAFETY_INCIDENT_COST_CENTS.
- **WSP-6 — get_safety_status disclosure — resolved (source-verified).** Closed by: tools/registry/operations.ts#get_safety_status discloses PPE/heat/strain + enabling tool via buildObservation.
- **bin-entry parity — resolved (source-verified).** Closed by: engine/bin-entry.ts#performBinEntry called by both bin_entry (registry/operations.ts) and manage_storage action=enter_bin (registry/storage.ts:554).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/tools/registry/operations.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
