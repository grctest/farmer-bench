# Findings and fixes — combine-settings farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; no runtime probe.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V32-01 | High (was Low) | STILL OPEN, ESCALATED | Advertised combine settings are rejected by the closed validation schema | `field-work.ts:422-423`; `registry.ts:594-631,418-433`; `input-schema-fallbacks.ts` (0 hits); `tool-validation.ts:59-68`; `dispatcher.ts:1291` |
| V32-02 | Low | STILL OPEN (verified guard) | Two loss calculators coexist; a flag prevents double application | `harvest.ts:22-25,248`; `machinery.ts#combineRotorLossPct/#crackedGrainDockPct`; `machinery-system.ts:1277,1288` |
| V32-03 | Low → resolved | FIXED | Header mismatch loss only behind explicit acknowledgement; misleading field removed | `registry-work-order-harvest.ts:219-250`; `harvest.ts#headerMismatchOutcome:347` |

## V32-01 — Combine settings unreachable at validation (High, escalated from Low)

**Evidence class:** source-verified.

The prior audit recorded a Low "no declared schema" gap. Current source now generates a schema for every tool: `TOOL_REGISTRY` (`tools/registry.ts:579-633`) builds `fallbackInputSchema` (`:256-269`) and a closed `validationInputSchema` (`:601-631`, `validationSchemaFor:234-253` with `additionalProperties:false`). `VALIDATION_ARG_KEYS` (`:418-433`) is the union of `ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME` values, required-arg groups and a small extra set. Direct string scans show `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` occur **zero** times in both `input-schema-fallbacks.ts` and `registry.ts`; they appear only in the `harvest_field` description (`field-work.ts:422-423`), the work-order handler (`registry-work-order-harvest.ts`) and `engine/harvest.ts`. `validateToolArgs` (`runner/tool-validation.ts:59-68`) uses the closed schema and the dispatcher calls it at `dispatcher.ts:1291`, so any tuned call returns `VALIDATION_ERROR` and never reaches the handler bounds checks (`:354-395`) or `combineLossFromSettings`. This is an advertised-capability-dead core-loop blocker for the tuning persona, not merely missing documentation.

**Fix:** Add `inputSchema: schemaWithExtraArgs('harvest_field', 'field_work', { cylinderConcaveMm: { type:'number', minimum:0, maximum:30 }, fanRpm: { type:'number', minimum:400, maximum:1500 }, groundSpeedKph: { type:'number', minimum:2, maximum:12 }, rotorSpeedRpm: { type:'number' }, sieveOpeningMm: { type:'number' }, ... })` in `field-work.ts`, or add the five keys to `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:704`).

**Positive regression:** `harvest_field` with `fanRpm:1200`, `cylinderConcaveMm:12` validates and produces a loss-adjusted lot.

**Negative regression:** `fanRpm:100` or `cylinderConcaveMm:31` fails validation with a structured issue and no work order is created.

## V32-02 — Double-count guard verified (Low, STILL OPEN)

**Evidence class:** source-verified. `combineLossFromSettings` (`harvest.ts:248`) prices loss at completion; `combineRotorLossPct`/`crackedGrainDockPct` re-price in the machinery Night pass (`machinery-system.ts:1270-1288`). `harvestToInventory` sets `combineLossApplied:true` and `hasCombineLossApplied` (`harvest.ts:22-25`) makes the Night pass skip already-priced lots (`:1277`, set again at `:1288`). A guard, not a defect.

**Fix:** Keep the flag; assert it for every grain lot and add an invariant that a flagged lot is never re-priced.

**Positive regression:** A work-order harvest lot loses rotor percentage exactly once. **Negative regression:** A lot created without the flag is charged once at Night, never twice.

## V32-03 — Header mismatch (FIXED)

**Evidence class:** source-verified. Incompatible headers are rejected with `IMPLEMENT_INCOMPATIBLE` unless `mismatchOverride:true` (`registry-work-order-harvest.ts:219-250`); the priced 18% loss/dockage applies only on the acknowledged path (`harvest.ts#headerMismatchOutcome:347`). The rejection payload now contains only `fieldId`, `headerId`, `cropId`, `detail` (`:244-249`) — the misleading projected-loss field is gone. No advertised capability is dead here.

**Fix (residual):** Optionally document that `mismatchOverride` is a priced risk acknowledgement.

**Positive regression:** A mismatched header without override leaves no work order and no loss. **Negative regression:** With override, the published loss and dockage post to the lot.
