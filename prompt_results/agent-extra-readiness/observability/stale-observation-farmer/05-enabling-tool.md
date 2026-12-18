# Stage 5 - Enabling tool

**Verdict: BROKEN through the public tool path.** The alert and the engine name
enabling tools correctly, but the tool wrappers discard that data before the
agent sees it, and a fresh reading is not pointed at the prescription tool at all.

**Evidence:** source-verified; committed-artifact (`enabling-tools-baseline.json` read as text).
**Design reference:** `lat.md/tools.md#Tool contracts and perception`
(tools.md:43-51) on enabling-tool normalization and phantom-tool prevention.

## What works

- `src/farmbench/engine/imagery.ts#imageryAlerts` sets
  `enablingTool: 'order_imagery'` on every stale/expiring alert
  (imagery.ts:349-356, 378). `order_imagery` is a registered tool, so
  `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` and
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`
  resolve it instead of producing `UNKNOWN_TOOL`.
- `get_imagery_status` also returns top-level `enablingTool: 'order_imagery'`
  (`src/farmbench/tools/registry/imagery.ts`, registry/imagery.ts:104).
- The engine's stale refusal names the refresh tool and a reason:
  `applyImageryPrescription` returns `PRECONDITION_FAILED` with
  `reason: 'imagery reading has expired; re-order before prescribing'` and
  `enablingTool: 'order_imagery'` (imagery.ts:274-283).
- The no-zone refusal names the tool that can create zones:
  `NO_MANAGEMENT_ZONES` with `enablingTool: 'soil_test'` and
  `args: { samplingMode: 'precision_grid' }` (imagery.ts:292-303).

## What is broken or missing

### The tool wrapper throws the enabling data away (Medium, F4)

`src/farmbench/tools/registry/imagery.ts#imageryToolEntries` returns, for every
failure,

```ts
{ state, code: result.code, data: { orderId } }   // registry/imagery.ts:66-68
```

and for `order_imagery` `{ state, code: result.code, data: { fieldId, productId } }`
(registry/imagery.ts:48-50). The engine's `data.reason`, `data.enablingTool` and
`data.args` are not forwarded. The agent calling the registered tool therefore
never sees `order_imagery` on a stale refusal nor `soil_test` on a no-zone
refusal - the two hints the engine carefully builds.

The enabling-tool coverage gate already records this debt:
`scripts/enabling-tools-baseline.json:155` has
`"src/farmbench/tools/registry/imagery.ts#<dynamic>": 2` - two dynamic refusals
in this file accepted as unannotated.

### A fresh reading is never pointed at the apply tool (Low)

The only apply path is `apply_imagery_prescription`, but neither the alert (which
only fires near/after expiry) nor `get_imagery_status` names it. The status
readout for a fresh order says `enablingTool: order_imagery`, which is the
refresh path even when refreshing makes no sense. A text-only agent that just
bought a reading must discover the apply tool from the general tool list.

### The cap refusal names nothing (High, F3)

`orderImagery` returns bare `RECORD_CAP_EXCEEDED` when 12 orders are retained
(imagery.ts:153-156), and the wrapper forwards no enabling tool. There is in
fact no tool that can resolve it (no removal action exists), so the refusal is
terminal for the run.

## Fix

- Return the engine data on failure:
  `data: { orderId, ...result.data }` and
  `data: { fieldId, productId, ...result.data }`.
- Add an `enablingTools` pair for a fresh reading in status, e.g.
  `refresh: order_imagery`, `apply: apply_imagery_prescription` with the order id.
- Give the order cap a real remedy (pruning or a dismiss action) and name it.
