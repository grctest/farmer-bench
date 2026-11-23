# Stage 5 — Enabling tool

## Question

When a reading is stale or unusable, does the alert or result name a callable tool that can refresh or apply it?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:73` names `order_imagery` (refresh) and `apply_imagery_prescription` (apply). `lat.md/tool-domains.md#Work-order tools:25-29` documents the pattern where a blocked action annotates its result with `enablingTool` so an agent has an explicit recovery path; `lat.md/tools.md#Observations:19-25` gives the same pattern for work-order and machine-breakdown alerts.

## What works

- The "no zones" branch does name an enabling tool. `applyImageryPrescription` returns `NO_MANAGEMENT_ZONES` with `data: {fieldId, enablingTool:'soil_test', args:{samplingMode:'precision_grid'}, reason:'a precision-grid soil test must create management zones first'}` (`imagery.ts:239-250`). The `--seed 1` probe saw exactly this on days 1–15 for the first order.
- A fresh reading can be applied and a re-order is possible: after a precision-grid soil test created 3 zones, re-ordering `drone_thermal` and calling `apply_imagery_prescription` returned `OK` with `variableIrrigation` written to all three zones (stage 7).
- `buy_sensor` is available for the sensor side (`registry/info-economy.ts:246`), so an agent can install hardware named by the info docs.

## What is broken or missing for an AI agent

- **The stale alert names no enabling tool.** Probe of the alert object: `{id, kind, message, severity}` with `hasEnablingTool: false`, `hasRequires: false` — message only `"Imagery reading for F-001 is stale"`. The agent is told *that* it is stale, not that `order_imagery` is the refresh path.
- **The post-expiry rejection names no enabling tool.** `apply_imagery_prescription` on the stale order returns `PRECONDITION_FAILED` and the registry wrapper returns only `{orderId}` (`registry/imagery.ts:60-63`), unlike the `NO_MANAGEMENT_ZONES` branch. There is no "re-order via `order_imagery`" hint. Probe: `prevOrderPrescribeCodeNow: 'PRECONDITION_FAILED'`.
- **The one enabling tool that is named is broken in the live tree.** The `NO_MANAGEMENT_ZONES` result tells the agent to call `soil_test {samplingMode:'precision_grid'}`, but `--seed 1` isolation showed that call writes management zones with `yieldPotentialPct: 101–102`, failing `assertManagementZone`/`optionalPercent` on the next tick (`TypeError: field F-001 management zone Z-03 is invalid`, `invariants-advanced-systems.ts:821`). The agent following the engine's own advice crashes the season (finding F2). The main probe had to clamp the zone value in probe-only state to continue.

## Fix

1. Add `enablingTool: 'order_imagery'` and `args: {fieldId, productId}` to `imageryAlerts` output, and surface them in `buildObservation`'s alert entry.
2. In `applyImageryPrescription`, make the `PRECONDITION_FAILED` result carry `data: {enablingTool: 'order_imagery', args:{fieldId: order.fieldId}, reason:'re-order imagery to obtain a fresh reading'}` and propagate it through `registry/imagery.ts:60-63`.
3. Clamp `yieldPotentialPct` to `[0,100]` in `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:1326-1374` (or in `persistVariableRateToField`) so the named enabling tool is actually usable; add a `--seed 1` regression that `soil_test precision_grid` followed by `end_phase` does not throw.

## Evidence citations

`src/farmbench/engine/imagery.ts#applyImageryPrescription:239-250` (NO_MANAGEMENT_ZONES), `:225-230` (PRECONDITION_FAILED), `#imageryAlerts:296-314`; `src/farmbench/tools/registry/imagery.ts:58-64`; `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:1326-1374`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertManagementZone:796-824`; `--seed 1` probe fields `stage5.staleAlertMessageNamesTool`, `stage5.soilTestCode`, `stage5.prevOrderPrescribeCodeNow`, `zoneWorkaround`.
