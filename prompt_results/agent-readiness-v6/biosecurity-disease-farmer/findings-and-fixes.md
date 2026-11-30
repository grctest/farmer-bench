# Findings and fixes — biosecurity and reportable-disease farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### BF-02 — Medium — issueMovementCertificate persists evasionMarker and the permit handler posts a violation plus notices, but postEvasionFine runs only inside …

**Finding (source-verified).** issueMovementCertificate persists evasionMarker and the permit handler posts a violation plus notices, but postEvasionFine runs only inside livestockSaleGate; with no later sale no deterministic fine is observable. Applies to stage(s) 3,5.

**Fix.** Call postEvasionFine in registry-livestock-followups.ts#invoke immediately when permit.evasion is non-null; the once-only map prevents double charge; emit AVIAN_EVASION at permit time.

**Positive regression scenario (proposed).** An unreported HPAI move posts the 25,000-cent fine and notice on the same call even with no later sale.

**Negative regression scenario (proposed).** A reported, certified movement posts no fine.

### BF-04 — Low — NOTICE-EVASION-SPREAD and NOTICE-EVASION ids are built from year/day/herdId with no unique suffix while other notices use core/ids

**Finding (source-verified).** NOTICE-EVASION-SPREAD and NOTICE-EVASION ids are built from year/day/herdId with no unique suffix while other notices use core/ids.ts#uniqueNoticeId; two same-day evasions for one herd collide. Applies to stage(s) 3.

**Fix.** Use core/ids.ts#uniqueNoticeId for EVASION_SPREAD and AVIAN_EVASION ids in registry-livestock-followups.ts.

**Positive regression scenario (proposed).** Two same-day evasions from one herd produce two distinct notice ids.

**Negative regression scenario (proposed).** A single evasion produces exactly one notice.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **BF-01 — livestockSaleGate parity (High) — resolved (source-verified).** Closed by: engine/livestock-sale-gate.ts#livestockSaleGate called before mutation at markets.ts, registry-livestock-sales.ts, animal-care.ts, registry-livestock.ts, registry-livestock-depth.ts; echoes evasionFinePosted.
- **BF-03 — purchase certificate retained after ring eviction — resolved (source-verified).** Closed by: engine/livestock-cohorts.ts#appendHerdMovement retains purchaseOnFile.certificateId; engine/livestock-movements.ts#issueMovementCertificate persists evasionMarker.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-health.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
