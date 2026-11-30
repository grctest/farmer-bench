# Findings and fixes — maintenance-shop farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### MSH-06 — Medium — `get_upkeep` exposes debt aggregates only under `realism_v1`, hiding accumulated upkeep debt in the default ruleset (line moved 682→696)

**Finding (source-verified).** `get_upkeep` exposes debt aggregates only under `realism_v1`, hiding accumulated upkeep debt in the default ruleset (line moved 682→696). Applies to stage(s) 6,7.

**Fix.** Publish a standard-ruleset summary (ledger size and total debt) with an explicit provenance label; keep the detailed comparison realism-only.

**Positive regression scenario (proposed).** A standard run discloses that upkeep debt exists and names the enabling tool.

**Negative regression scenario (proposed).** `get_upkeep` omits debt entirely under `standard` (current behavior).

### MSH-12 — Medium — Event damage sets `condition: 0` without resale recomputation while scoring reads the stored resale basis, so a damaged machine retains pre-damage …

**Finding (source-verified).** Event damage sets `condition: 0` without resale recomputation while scoring reads the stored resale basis, so a damaged machine retains pre-damage NAV (line moved 519→706 since prior audit). Applies to stage(s) 6,7.

**Fix.** Call `withRecomputedResale` wherever event damage writes condition, or derive the scoring resale bucket from condition and catalog basis.

**Positive regression scenario (proposed).** A damaged machine's NAV resale bucket falls after the damage event.

**Negative regression scenario (proposed).** Condition drops to 0 while the resale bucket is unchanged (current behavior).

### MSH-08 — Low — `DEFAULT_SHOP_BAY_HOURS = 16` is a constant with no state field or upgrade tool, capping shop throughput all season

**Finding (source-verified).** `DEFAULT_SHOP_BAY_HOURS = 16` is a constant with no state field or upgrade tool, capping shop throughput all season. Applies to stage(s) 4.

**Fix.** Add a persisted bay-hours field with a build/upgrade tool and invariant bounds.

**Positive regression scenario (proposed).** An upgrade raises concurrent job capacity and is reflected in status reads.

**Negative regression scenario (proposed).** Bay capacity stays 16 regardless of investment (current behavior).

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **MSH-10 — no fixed-seed shop lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,63 declares v6-maintenance-shop-farmer; runner/lifecycle-drivers-environmental.ts:1746 spreads it; runner/scenario-library.ts:847-853 runs it.
- **MSH-13 — absent symbols — resolved (source-verified).** Closed by: service Night wiring via engine/machinery-system.ts#createMachinerySystem; symbols present at current source.
- **MSH-05 — maintenanceDue hours — resolved (source-verified).** Closed by: engine/machinery.ts#maintenanceDue exposes hoursUntilService/dueInHours.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`. Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/tools/registry/machinery.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
