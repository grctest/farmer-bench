# 01 — Tool exposure

## Scope

Are the imagery order, prescription and status tools registered, routed and
callable from a fixed-seed `--seed 1` run, and does the observation expose
freshness state before the agent acts?

## What the docs promise

- `lat.md/crops.md#Precision imagery and decision support`: `order_imagery`,
  `apply_imagery_prescription` and `get_imagery_status` are registered by
  `src/farmbench/tools/registry/imagery.ts#imageryToolEntries`;
  `IMAGERY_PRODUCTS` publishes satellite and drone products with cost, revisit,
  cloud risk and noise bands; `orderImagery` draws on the dedicated `imagery`
  stream.
- `lat.md/information-programs.md#Information dating`: every dated artifact
  shares the fixed 365-day algebra and `infoNotExpired` decides freshness.

## What the code does (source-verified)

- `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` (line 19)
  registers three tools:
  - `order_imagery` (line 26) — `phase: 'M/A/E'`, mutating, costed;
  - `apply_imagery_prescription` (line 57) — `phase: 'M/A/E'`, mutating,
    45,000-cent prescription fee;
  - `get_imagery_status` (line 75) — `phase: '*'`, `readOnly: true`.
- `src/farmbench/tools/registry.ts` imports and spreads `imageryToolEntries`
  (lines 57 and 162), so all three enter `TOOL_REGISTRY` and
  `providerVisibleTools()`.
- The dispatcher reaches the engine through
  `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool.invoke` →
  `orderImagery` (`src/farmbench/engine/imagery.ts:142`),
  `applyImageryPrescription` (`src/farmbench/engine/imagery.ts:264`) and
  `imageryAlerts` / `imageryFresh` / `imageryDaysToExpiry`
  (`src/farmbench/engine/imagery.ts:364`).
- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) calls
  `observe-views.ts#imageryObservation` (line 4868) per field and merges
  `imageryAlerts(state)` into the alert fan-in (`observe-views.ts:7618`). The
  field slice publishes `fresh`, `daysToExpiry`, `validUntilDay`,
  `validUntilYearIndex`, `confidence`, `nitrogenFactor`, `irrigationFactor`
  and `enablingTool` (`observe.ts:1633`).
- The generated fallback table
  `src/farmbench/tools/input-schema-fallbacks.json` carries the argument keys
  for both mutating tools (`fieldId`/`field_id`, `productId`/`product_id`,
  `orderId`/`order_id`), so the public surface and schema bridge agree.

## Probe evidence (`--seed 1`)

`probes/probe-01-tool-exposure.seed1.ts` (output
`probe-01-tool-exposure.seed1.out`), fresh run:

| Tool | Registered | Provider-visible | Phase | Read-only |
|---|---|---|---|---|
| `order_imagery` | yes | yes | `M/A/E` | no |
| `apply_imagery_prescription` | yes | yes | `M/A/E` | no |
| `get_imagery_status` | yes | yes | `*` | yes |

- `get_imagery_status` before ordering: `ok: true`, `code: OK`, `orders: 0`,
  `alerts: 0`, top-level `enablingTool: order_imagery`.
- `order_imagery({fieldId: 'F-001', productId: 'satellite_ndvi'})` →
  `ok: true`, `{orderId: 'IMG-F-001-0-1-1', costCents: 90000}`; cash falls
  10,000,000 → 9,910,000 cents.
- `get_observation` after ordering: `fields[0].imagery = {fresh: true,
  daysToExpiry: 14, enablingTool: 'apply_imagery_prescription', …}`.
- No imagery alert is present on day 1 (`imagery:`-prefixed alert slice empty).

## Verdict

**Pass.** All three tools are exposed, provider-visible, routed and callable
from a fresh seed-1 run, and the observation exposes the freshness state and
the enabling tool before the agent acts.

