# Findings and fixes — combine-settings farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### V32-01 — High — Combine settings unreachable at validation

**Finding (source-verified).** The prior audit recorded a Low "no declared schema" gap. Current source now generates a schema for every tool: `TOOL_REGISTRY` (`tools/registry.ts:579-633`) builds `fallbackInputSchema` (`:256-269`) and a closed `validationInputSchema` (`:601-631`, `validationSchemaFor:234-253` with `additionalProperties:false`). `VALIDATION_ARG_KEYS` (`:418-433`) is the union of `ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME` values, required-arg groups and a small extra set. Direct string scans show `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` occur

**Fix.** Add `inputSchema: schemaWithExtraArgs('harvest_field', 'field_work', { cylinderConcaveMm: { type:'number', minimum:0, maximum:30 }, fanRpm: { type:'number', minimum:400, maximum:1500 }, groundSpeedKph: { type:'number', minimum:2, maximum:12 }, rotorSpeedRpm: { type:'number' }, sieveOpeningMm: { type:'number' }, ... })` in `field-work.ts`, or add the five keys to `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:704`).

**Positive regression scenario (proposed).** `harvest_field` with `fanRpm:1200`, `cylinderConcaveMm:12` validates and produces a loss-adjusted lot.

**Negative regression scenario (proposed).** `fanRpm:100` or `cylinderConcaveMm:31` fails validation with a structured issue and no work order is created.

### V32-02 — Low — Double-count guard verified

**Finding (source-verified).** `combineLossFromSettings` (`harvest.ts:248`) prices loss at completion; `combineRotorLossPct`/`crackedGrainDockPct` re-price in the machinery Night pass (`machinery-system.ts:1270-1288`). `harvestToInventory` sets `combineLossApplied:true` and `hasCombineLossApplied` (`harvest.ts:22-25`) makes the Night pass skip already-priced lots (`:1277`, set again at `:1288`). A guard, not a defect.

**Fix.** Keep the flag; assert it for every grain lot and add an invariant that a flagged lot is never re-priced.

**Positive regression scenario (proposed).** A work-order harvest lot loses rotor percentage exactly once.

**Negative regression scenario (proposed).** A lot created without the flag is charged once at Night, never twice.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **V32-03 — header-mismatch projected-loss field — resolved (source-verified).** Closed by: tools/registry-work-order-harvest.ts#invoke (mismatchOverride + IMPLEMENT_INCOMPATIBLE; misleading projected-loss field removed from the rejection payload at :244-249).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`. Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
