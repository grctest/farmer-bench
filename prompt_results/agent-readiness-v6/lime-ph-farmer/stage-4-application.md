# Stage 4 - Application

Goal: order lime through `order_input`, then `apply_lime` with field, rate aliases, optional zone/zones, `spreaderId` and machine/operator inputs; verify inventory reservation, queueing, `applyLimeWorkOrder` -> `applyLime`, stale-season aging and the fixed class ceiling separate from pH.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `apply_lime` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` order 16.5, phase `M/A/E`; handler `createLimeWorkOrder` (`src/farmbench/tools/registry-work-order-lime.ts:31-259`) | source-verified |
| Field | `UNKNOWN_FIELD` (`:35-38`) | source-verified |
| Product | soil amendment priced per ton (`:39-56`); shipped catalog has only `lime` at 3,500c/t | source-verified |
| Rate | number in (0, 10] t/ac, all four aliases (`:57-75`) | source-verified |
| Zone scope | `acresForZoneCreate` resolves zoneId/zones; acres must be > 0 and <= field acres (`:77-100`) | source-verified |
| Inventory check | requested tons <= available tons of that product (`:101-119`); no reservation is written - F-LP-04 | source-verified |
| Spreader | owned machine + catalog `spreader` with `fertilize` capability + `lime_spreader_kit` (`:120-176`), with `LIME_SPREADER_REQUIRED` naming `buy_machine`/`configure_machine` | source-verified |
| pH ceiling | refused at `LIME_PH_CEILING` 7 (`:177-184`) | source-verified |
| Incorporation | omitted/false means surface pass (30% credit), explicit true means full credit (`:186-193`) | source-verified |
| Queue / activation | `createOperationWorkOrder` then `maybeActivateCropWorkOrder` with `requireRunnable` (`:194-202`) | source-verified |
| Expected delta | `applyLime(field.soil, effectiveRate)` on the whole field (`:207-212`), while completion scales by `order.acres / field.acres` (`src/farmbench/engine/crop-operations.ts:749-761`) - F-LP-03 | source-verified |
| Completion | `applyLimeWorkOrder` (`crop-operations.ts:691-...`): consumes `lime` tons, scales pH to the treated share, writes `field.lime` status/date | source-verified |
| Stale-season aging | `limeStaleStatus` (see stage 1); retest inside the window clears the drag | source-verified |
| Class ceiling separate | `soilClassYieldMultiplier` is a different multiplier from `phQualityFactor` (`lat.md/enterprise-economics.md#Varieties and soil grading`) | source-verified |
| Multi-zone plan | `createLimeVraWorkOrders` books zones sequentially and returns overall `OK` with a per-zone summary even when some fail (`registry-work-order-lime.ts:322-455`) - F-LP-02 | source-verified |

## Trace

`order_input product=lime` -> inventory. `apply_lime` -> field/product/rate/zone checks -> inventory availability -> spreader gate -> pH ceiling -> work order (`lime_soil`) -> bind or queue -> scheduler completion -> `applyLimeWorkOrder` -> inventory tons consumed, treated-share pH step, `field.lime` stamp, fertilizer/inventory ledger. Two orders can pass the availability check against the same tons because nothing reserves them; the later completion fails its inventory check.

## Verdict

Partially functional (source-verified). The spreader-gated application settles pH, but booking does not reserve inventory, the multi-zone plan is not atomic, and the expected pH delta is overstated for zone orders.
