# Findings and fixes — preventive herd-health farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### PHH-11 — Low — Programme diagnostics and vaccination never call `recordCareTask`, so no care-ledger stamp or neglect penalty is recorded

**Finding (source-verified).** Programme diagnostics and vaccination never call `recordCareTask`, so no care-ledger stamp or neglect penalty is recorded. Applies to stage(s) 4.

**Fix.** Stamp a care record on each completed programme task using the same state-derived operator as the diagnostic gate, so care and programme routes cannot double-charge.

**Positive regression scenario (proposed).** A completed programme task appears in `careStatus` and clears neglect.

**Negative regression scenario (proposed).** Care status shows the herd neglected despite completed programme tasks.

### PHH-8 — Low — `herdWorkFor` returns a synthetic zero-excursion fridge and Night materializes it only on outage or when already present, so a programme-only powered …

**Finding (source-verified).** `herdWorkFor` returns a synthetic zero-excursion fridge and Night materializes it only on outage or when already present, so a programme-only powered farm reports a perfect cold chain without recorded state. Applies to stage(s) 5.

**Fix.** Materialize `extendedSystems.herdWork` on first vaccination/programme scheduling, or mark the synthetic view `status:'unobserved'`.

**Positive regression scenario (proposed).** A scheduled vaccination creates a visible fridge record; a later excursion decays efficacy from it.

**Negative regression scenario (proposed).** Status keeps showing zero excursions with no seam ever written.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **PHH-12 — no herd-health lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,70 declares v6-herd-health-programme-farmer; spread at runner/lifecycle-drivers-environmental.ts:1746.
- **PHH-6 — due gating — resolved (source-verified).** Closed by: engine/herd-health-programme.ts#taskIsDue returns TASK_NOT_DUE (:234,397).
- **PHH-4 — routineOperatorSkill replaces caller skill — resolved (source-verified).** Closed by: tools/registry/herd-health.ts:91 -> engine/routine-husbandry.ts#routineOperatorSkill.
- **PHH Night wiring — cold-chain — resolved (source-verified).** Closed by: engine/labor-system.ts:700 calls #advanceHerdWorkNight.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
