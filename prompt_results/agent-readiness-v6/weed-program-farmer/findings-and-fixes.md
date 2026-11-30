# Findings and fixes — weed-program farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-41-1 — Medium — `weedCompletionCharges` suppresses a charge when any ledger posting memo contains `(<order

**Finding (source-verified).** `weedCompletionCharges` suppresses a charge when any ledger posting memo contains `(<order.id>)` (`agronomy.ts:420-424`); an unrelated posting with that substring blocks a legitimate pass charge. Applies to stage(s) 4.

**Fix.** Use a dedicated order-id marker (as `guarantee_fee_paid:` does) instead of a memo substring for dedupe.

**Positive regression scenario (proposed).** Each completed weed order posts exactly one charge.

**Negative regression scenario (proposed).** Re-running completion for the same order still posts no second charge.

### M-41-2 — Medium — `withRecordedSprayMode` falls back to `effect

**Finding (source-verified).** `withRecordedSprayMode` falls back to `effect.productId` as the mode when `productMode` is undefined (`field-work-resistance.ts:42`), so two distinct unlabelled products with the same real mode cannot share a same-mode streak. Applies to stage(s) 3.

**Fix.** Derive mode from the catalog product's mode-of-action field, or reject sprays without a published mode.

**Positive regression scenario (proposed).** Two products with the same mode increment the streak once.

**Negative regression scenario (proposed).** Switching product ids without switching mode cannot reset resistance.

### E-41-1 — Economic — No fixed-seed persona run; committed reference belongs to the scripted driver

**Finding (source-verified).** No fixed-seed persona run; committed reference belongs to the scripted driver. Applies to stage(s) 7.

**Fix.** Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare rotated, mechanical and treadmill NAV.

**Positive regression scenario (proposed).** Resistance-aware weed control yields higher persona NAV than treadmill chemistry.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **L-41-3 — seedbank projection unwired — resolved (source-verified).** Closed by: tools/registry/observability.ts:433 -> engine/soil.ts#projectWeedSeedbank (live status-read caller).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry/field-work-resistance.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
