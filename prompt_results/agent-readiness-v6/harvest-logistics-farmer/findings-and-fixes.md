# Findings and fixes — harvest-logistics farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### V33-01 — High — Cart starvation remains alert-only

**Finding (source-verified).** The prior audit's mechanism — caller-authored `cartCapacityBu` via `registry/harvest-logistics.ts:38` — is

**Fix.** Resolve `cartId` to an owned machine capacity (reject unknown ids, admit `cartId` in the schema) and feed `starvationRisk` into `capacityResourcesForState` or completion throughput.

**Positive regression scenario (proposed).** A small cart bound to a real machine reduces completed bushels versus a large cart on the same field.

**Negative regression scenario (proposed).** An unknown `cartId` is rejected and cannot be neutralised by a caller capacity.

### V33-03 — High — Straw fate unreachable and unconsumed

**Finding (source-verified).** `manage_harvest action=straw` reads `fate` (`registry/harvest-logistics.ts:93`); `fate` occurs zero times in either schema vocabulary file, so closed validation rejects the call before the handler's `bale`/`chop`/`graze` check (`:94-100`). Even if called internally, `setStrawFate` (`harvest-logistics.ts:207-224`) writes `field.strawFate`, whose only readers are `observe-views.ts:1432` and tool status (`registry/harvest-logistics.ts:117-121`); `residueKgHaForHarvest` (`crop-completion.ts`) does not consult it and no bale/grazing work-order caller exists. The advertised capability is now dead at the public boundary, not merely advisory.

**Fix.** Admit `fate` in the `manage_harvest` schema, and pass `field.strawFate` into `residueKgHaForHarvest` (bale removes, chop/graze returns) with a work-order requirement for bale/graze.

**Positive regression scenario (proposed).** Bale fate leaves less residue and produces a bale lot; chop returns residue to the field.

**Negative regression scenario (proposed).** An unsupported fate is rejected with `VALIDATION_ERROR` and leaves the field unchanged.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **V33-02 — crew booking gates hand harvest — resolved (source-verified).** Closed by: tools/registry-work-order-harvest.ts#handHarvestCrewCovers (called at :491; QUEUED + HAND_HARVEST_CREW_REQUIRED with enablingTool activate_work_order).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/crop-operations.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
