# Findings and fixes — welfare-premium farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### WP-03 — Low — `PROCESSOR_WELFARE_MINIMUM = 50` is local to `livestock-health

**Finding (source-verified).** `PROCESSOR_WELFARE_MINIMUM = 50` is local to `livestock-health.ts` while the canonical floor is `WELFARE_MINIMUM_STANDARD` via `livestock-processing.ts`; both are 50 today but can drift. Applies to stage(s) 6.

**Fix.** Import and use `WELFARE_MINIMUM_STANDARD` in the pickup outcome instead of duplicating the literal.

**Positive regression scenario (proposed).** Pickup refusal tracks the canonical floor after a catalog change.

**Negative regression scenario (proposed).** Pickup and delivery disagree on the floor.

### WP-04 — Low — `processorPickupOutcome` receives the average `healthPct` of species herds, not `herdWelfare(

**Finding (source-verified).** `processorPickupOutcome` receives the average `healthPct` of species herds, not `herdWelfare(...).score`, so pickup risk is a health proxy. Applies to stage(s) 5.

**Fix.** Pass `herdWelfare(state, herd).score` (with a documented no-herd default) into the pickup outcome.

**Positive regression scenario (proposed).** A high-welfare, low-health herd is no longer refused on a welfare proxy.

**Negative regression scenario (proposed).** Pickup risk still ignores the welfare band.

### WP-05 — Low — Stale header comment claims stocking/grazing helpers have no tick/tool callers, contradicted by live callers

**Finding (source-verified).** Stale header comment claims stocking/grazing helpers have no tick/tool callers, contradicted by live callers. Applies to stage(s) 3.

**Fix.** Update the comment to reflect wired tick callers, retaining only genuine hay/silage caveats.

**Positive regression scenario (proposed).** Comment matches the live call graph.

**Negative regression scenario (proposed).** Auditors keep reading a live seam as dead.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **WP-02 — no welfare-premium lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,49 declares v6-welfare-premium-farmer; spread at runner/lifecycle-drivers-environmental.ts:1746.
- **WP-01 — care-feed money-mint (Critical) — resolved (source-verified).** Closed by: engine/care.ts#creditCareReserves (inventory-backed balanced posting); all-outlet engine/livestock-sale-gate.ts#livestockSaleGate and state-derived settledLotPriceCents.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/animal-care.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
