# Stage 6 — Label gates

**Do stage ladders, buffers and REI actually constrain each spray/weed pass?**

## Intended behavior

`lat.md/compliance-trade.md#Application label checks` says product labels are enforced as data — rate, crop stage, buffer, pollinator, re-entry and resistance rules decide whether an application is legal — with `checkApplicationLabel` as the single gate and `CROP_STAGE_LADDER`/`stageAllowed`, `bufferMet`, `reiUntilTickFromHours` and `REI_OVERRIDE_MODES` as its inputs. `lat.md/crop-operations.md#Interventions` says spray efficacy and re-entry shape outcomes. A weed-program manager expects an off-stage or buffer-violating pass to be refused (or at least to carry an actionable remedy) and an REI window to close the field.

## What works now

- `checkApplicationLabel` (`src/farmbench/engine/application-constraints.ts#checkApplicationLabel:340`) is invoked through `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:85`) with state-derived conditions (`src/farmbench/tools/registry-work-orders.ts:1082-1099`), producing warnings/violations that feed the night inspection lottery. The blocking taxonomy `BLOCKING_LABEL_REASONS`/`isBlockingLabelReason` exists (`work-order-label-checks.ts:226-231`).
- **REI is a genuine activation gate.** `activate_work_order` checks `reiEntryBlocked(field.rei.untilTick, state.clock.ticks)` and returns `REI_ACTIVE` with `untilTick`, unless a logged supervisor override (`reiAcknowledgedBy` / `reiOverride:'supervisor_override'`) is supplied (`src/farmbench/tools/registry-work-order-activation.ts:373-412`). Probe: a spray at day 62 set `field.rei.untilDay = 63`, and a later spray at day 64 was allowed — the window was real and short.
- **Realism zoned sprays do block**: `checkZoneSprayBlocks` returns `LABEL_VIOLATION` with the list of blocking reasons before order creation (`registry-work-orders.ts:1035-1078`). `spray_field` also enforces a fresh-scout / resistance gate (`src/farmbench/tools/registry/field-work.ts:93-133`) and calibration/nozzle/tank-mix/expired-stock setup checks.

## What is broken / missing now

- **In `standard`, label checks are recorded, never blocking.** The comment at `src/farmbench/tools/registry-work-orders.ts:1080-1081` is explicit: "Label compliance is evaluated here but recorded, never blocking: every cut logs a violation for the Night inspection lottery." `applySprayLabelChecks` returns a `flagged` state and `warnings`, then `createOperationWorkOrder` runs regardless (`:1098-1117`). Stage-ladder, drift, buffer, pollinator and max-rate violations therefore do not stop a pass; blocking is gated behind `rulesetId === 'realism_v1'` and zoned sprays (WF-06, Medium).
- **The documented `bufferM` ticket argument is unusable.** The `spray_field` tool description advertises `bufferM (>=0)` as part of the optional ticket (`field-work.ts:178`), but `bufferM` is absent from the tool's accepted keys — the probe returned `VALIDATION_ERROR ... must NOT have additional properties`. The accepted buffer-adjacent keys are `distanceToSensitiveM`/`distance_to_sensitive_m`, which are not what the description tells the agent to send (WF-09, Medium). The same risk applies to other advertised ticket keys (`stopRule`, `readBack`, `mapRef`, `rateCardId`) that do not appear in the generated schema.
- **REI is easy to bypass.** `spray_field` auto-binds `machine_id`/`operator` and activates in one call, so the documented "pass machine_id and operator to activate" path rarely surfaces the REI block as a decision; the override is logged but the agent is not forced to reconsider the pass.
- **Resistance gate is unreachable** (stage 3), so the one resistance label rule that could block a pass never fires within a season.

## Exact fixes

1. In `createSprayWorkOrder` (`registry-work-orders.ts:1080-1117`), refuse `standard` sprays whose `labelChecks.warnings` include a reason in `BLOCKING_LABEL_REASONS`, returning `LABEL_VIOLATION` with the reason and an actionable notice; keep non-blocking reasons warning-only.
2. Add `bufferM` (and the other documented ticket keys) to the `spray_field` accepted argument set / `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts`, or correct the tool description at `field-work.ts:178` to name `distanceToSensitiveM`.
3. Require an explicit acknowledgement argument for an REI override on auto-activated `spray_field` calls, and surface `field.rei.untilDay` in `get_field_status`/`buildObservation` (stage 1 fix).
4. Rebase the resistance gate to a 2–3 same-mode streak so it can actually constrain a pass (stage 3 fix).

## Status

WF-06 NEW (Medium), WF-09 NEW (Medium), WF-01 NEW (High — resistance gate). REI gate itself verified working (FIXED behavior).
