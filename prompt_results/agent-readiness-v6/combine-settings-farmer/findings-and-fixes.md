# Findings and fixes — combine-settings farmer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V32-01 | Low | STILL OPEN | `harvest_field` exports no input schema for the advertised settings | `field-work.ts#fieldWorkToolEntries:382-390`; `tool-validation.ts#validateToolArgs` |
| V32-02 | Low | STILL OPEN (verified guard) | Two loss calculators coexist, but a flag prevents double application | `harvest.ts#combineLossFromSettings:248`; `machinery.ts#combineRotorLossPct:1374/#crackedGrainDockPct:1403`; `machinery-system.ts:1277`; `crop-completion.ts:2217` |
| V32-03 | Low → resolved | FIXED | Header mismatch loss only live behind caller acknowledgement (misleading field removed) | `registry-work-order-harvest.ts:219-252`; `harvest.ts#headerMismatchOutcome:347`; `machine-capability.ts:710` |

## V32-01 — `harvest_field` exports no input schema for the advertised settings (Low, STILL OPEN)

**Evidence class:** source-verified.

`harvest_field` (`field-work.ts:382-390`) lists `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` in its description but declares no `inputSchema` (the only field-work tool with one is `soil_test` at `:659`). `validateToolArgs` returns `ok:true` when schema is undefined, so Ajv performs no structural validation; the handler bounds-checks concave 0–30, fan 400–1500 and ground speed 2–12 (`registry-work-order-harvest.ts:354-395`). Runtime guard exists; exported schema parity does not.

**Fix:** Add a typed `inputSchema` to `harvest_field` mirroring the five settings and aliases, keeping `validateToolArgs` as the first gate.

**Positive regression:** A call with `fanRpm:100` fails validation with a structured issue before reaching the handler.

**Negative regression:** A call with `cylinderConcaveMm:31` is rejected with `VALIDATION_ERROR` and no work order is created.

## V32-02 — Two loss calculators coexist, but a flag prevents double application (Low, verified guard, STILL OPEN)

**Evidence class:** source-verified.

`combineLossFromSettings` prices loss at work-order completion (`crop-completion.ts:1873`); `combineRotorLossPct`/`crackedGrainDockPct` re-price in the machinery Night pass (`machinery-system.ts:1270-1288`). `harvestToInventory` sets `combineLossApplied:true` (`crop-completion.ts:2217`) and `hasCombineLossApplied` makes the Night pass skip already-priced lots (`machinery-system.ts:1277`). Verified guard, not a defect; any lot-creation path omitting the flag is charged once at Night only.

**Fix:** Keep the flag and assert it in `harvestToInventory` for every grain lot; add an invariant that a flagged lot is never re-priced by the fleet pass.

**Positive regression:** A work-order harvest lot loses rotor percentage exactly once between completion and the next Night.

**Negative regression:** A lot created without the flag is charged once at Night and never twice.

## V32-03 — Header mismatch loss only live behind caller acknowledgement (FIXED)

**Evidence class:** source-verified.

Incompatible headers are rejected with `IMPLEMENT_INCOMPATIBLE` unless `mismatchOverride:true` (`registry-work-order-harvest.ts:219-252`); the priced 18% loss/dockage applies only on the acknowledged path (`harvest.ts#headerMismatchOutcome:347`, `machine-capability.ts:710`). The prior concern that the rejection response displayed `mismatchLossPct` as an already-incurred cost is resolved: the current rejection data contains only `fieldId`, `headerId`, `cropId` and `detail` (`:244-249`). No advertised capability is dead; the override is an explicit priced decision.

**Fix (residual):** none required; optionally document that `mismatchOverride` is a priced risk acknowledgement.

**Positive regression:** A mismatched header without override leaves no work order and no loss posted.

**Negative regression:** A mismatched header with override posts the published loss and dockage to the resulting lot.
