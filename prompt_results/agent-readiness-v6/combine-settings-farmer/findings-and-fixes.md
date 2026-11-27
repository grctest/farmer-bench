# Findings and fixes

Severity-ranked findings with exact fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V32-01 | Low | harvest_field exports no input schema for the advertised settings | tools/registry/field-work.ts#fieldWorkToolEntries:343-350; runner/tool-validation.ts#validateToolArgs:54-57; tools/registry-work-order-harvest.ts:354-395 |
| V32-02 | Low | Two loss calculators coexist, but a flag prevents double application | engine/harvest.ts#combineLossFromSettings:248; engine/machinery.ts#combineRotorLossPct:1374/#crackedGrainDockPct:1403; engine/machinery-system.ts:1225-1248; engine/crop-completion.ts:2217 |
| V32-03 | Low | Header mismatch loss is only live behind caller acknowledgement | tools/registry-work-order-harvest.ts#createHarvestWorkOrder:219-252; engine/scheduler/machine-capability.ts:700-725; engine/harvest.ts#headerMismatchOutcome:347 |

## V32-01 — harvest_field exports no input schema for the advertised settings (Low)

**Evidence class:** source-verified

The `harvest_field` definition lists `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` in its description but declares no `inputSchema`. `validateToolArgs` returns `ok:true` when schema is undefined, so Ajv performs no structural validation; the handler bounds-checks concave 0-30, fan 400-1500 and ground speed 2-12 (registry-work-order-harvest.ts:354-395). The runtime guard exists, but exported schema parity does not (source-verified).

**Fix:** Add a typed `inputSchema` to `harvest_field` mirroring the five settings and their aliases, keeping `validateToolArgs` as the first gate.

**Positive regression:** A call with `fanRpm:100` fails validation with a structured issue before reaching the handler.

**Negative regression:** A call with `cylinderConcaveMm:31` is rejected with `VALIDATION_ERROR` and no work order is created.

## V32-02 — Two loss calculators coexist, but a flag prevents double application (Low)

**Evidence class:** source-verified

`combineLossFromSettings` prices loss at work-order completion while `combineRotorLossPct`/`crackedGrainDockPct` re-price it in the machinery Night pass. The `combineLossApplied` flag set by `harvestToInventory` (crop-completion.ts:2217) makes the Night pass skip already-priced lots (machinery-system.ts:1236). Verified guard, not a defect; any lot-creation path omitting the flag is charged once at Night only (source-verified).

**Fix:** Keep the flag and assert it in `harvestToInventory` for every grain lot; add an invariant that a flagged lot is never re-priced by the fleet pass.

**Positive regression:** A work-order harvest lot loses rotor percentage exactly once between completion and the next Night.

**Negative regression:** A lot created without the flag is charged once at Night and never twice.

## V32-03 — Header mismatch loss is only live behind caller acknowledgement (Low)

**Evidence class:** source-verified

An incompatible header is rejected with `IMPLEMENT_INCOMPATIBLE` unless the caller passes `mismatchOverride:true` (registry-work-order-harvest.ts:239-252). The priced 18% loss and dockage from `headerMismatchOutcome` therefore apply only on the acknowledged path; the rejection response also displays `mismatchLossPct`, which could be read as an already-incurred cost (source-verified).

**Fix:** Relabel the rejection field `projectedMismatchLossPct` and require a catalog/field reason for the override to count as an explicit priced risk decision.

**Positive regression:** A mismatched header without override leaves no work order and no loss posted.

**Negative regression:** A mismatched header with override posts the published loss and dockage to the resulting lot.
