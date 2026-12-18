# Stage 3 — Application mechanics (`lime`)

**Result: partially functional.** Evidence class: **source-verified**. No runtime probe.
Core application is live; the surface→till incorporation sub-mechanic is a fixed step
not tied to the booked rate (L-1).

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Exactly one `apply_lime` entry (`tools/registry/field-work.ts:605-642`), phase `M/A/E`, domain `field_work`; schema admits `fieldId/field_id`, four rate aliases, `spreaderId`, `incorporationPlanned`, `acres`, zone-scope keys. Required alternatives in `registry.ts:511-514`. |
| Reachable | pass | Needs delivered lime inventory, an owned spreader with `lime_spreader_kit`, a field below the pH ceiling, and positive cash for the bound work order; all are disclosed or gated with enabling tools. |
| Executed | pass | `createLimeWorkOrder` → `createOperationWorkOrder` (effect `lime_soil`) → `maybeActivateCropWorkOrder(requireRunnable:true)` → scheduler → `crop-completion.ts#applyCropWorkOrderCompletion` → `applyLimeWorkOrder`. |
| Effective | partial | Direct incorporated application raises pH via `applyLime(field.soil, rate)`; a surface pass credits 30% now, but the till pass adds a fixed 20% step toward 6.8 rather than the booked rate (L-1). |
| Observable/recoverable | pass | Booking returns `expectedPhDelta`, `hopperLoads`, `workingWidthM`, `incorporationPlanned`, and warnings; observation exposes `lime.status` and advisory rate. |
| Settled/durable | pass | `applyLimeWorkOrder` consumes `t` tons, posts a balanced `fertilizer`/`inventory` ledger pair, and stamps `field.lime` with status + applied clock; `runTick` runs `assertStateInvariants`. |
| Repeatable/economical | pass (technical) | Split applications and zone-scoped orders are distinct work-order ids; guard paths are non-destructive. Economics not probed (Stage 8). |

## Evidence matrix

| Material claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| `apply_lime` changes real soil, not just a notice | `engine/crop-operations.ts#applyLimeWorkOrder:746-752` calls `engine/soil.ts#applyLime` and writes `fields[fieldIndex].soil` at `:776-790` | source-verified | confirmed |
| Published rate/units drive the change | `applyLime` `shift = min(1, tonsPerAcre/2)`, `ph = min(8.5, ph + (6.8-ph)*shift)` (`soil.ts:733-745`); booking rate validated `(0,10]` t/ac (`registry-work-order-lime.ts:61-80`) | source-verified | confirmed |
| Surface pass credits 30% now | `registry-work-order-lime.ts:180-207`, `crop-operations.ts:743-752`, `spatial-nutrients-spray-health.ts#applyLimeToZones:1140-1148` | source-verified | confirmed |
| Till incorporation has a live caller | `crop-operations.ts#applyFieldOperationCompletion:1957-1995` (whole field), `engine/scheduler/zone-commit.ts:115-153` (zoned, final zone only) | source-verified | confirmed |
| Pending state is disclosed | booking warning `:265` "surface credit only, pending incorporation"; observation `lime.status` (`observe.ts:1106`, `observability.ts:654`) | source-verified | confirmed |
| Pending record stores no rate | `engine/state/foundation-seams.ts#LimeIncorporationState:213-218` has only status/appliedYearIndex/appliedDay/spreaderId | source-verified | confirmed (root of L-1) |
| Till step is fixed, not rate-based | `crop-operations.ts:1963-1969` uses `(6.8 - ph)*0.2`; zone form `zone-commit.ts:137-148` composes the same whole-field 20% step | source-verified | finding L-1 |
| Booked expected pH uses a different floor | `registry-work-order-lime.ts:205-211` uses `max(0.05, rate*0.3)`; settlement uses `rate*0.3` with no floor (`crop-operations.ts:745-752`) | source-verified | finding L-9 |
| `phQualityFactor` consumes persisted soil pH | `engine/agronomy.ts:2017-2019`, `engine/nutrient-demand.ts:772` | source-verified | confirmed (Stage 5) |
| Settlement ledger is balanced | `crop-operations.ts:753-772` debits `fertilizer` and credits `inventory` for exactly `valueTaken` | source-verified | confirmed |

## Complete trace

- **Public tool/action & schema:** `apply_lime` (order 16.5, phase `M/A/E`, domain
  `field_work`, action `lime`). Closed provider schema from
  `schemaWithExtraArgs('apply_lime','field_work',{...})` (`field-work.ts:614-638`),
  including `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`/`tons_per_acre` bounded
  `(0,10]`, `spreaderId`/`spreader_id`, `incorporationPlanned`/`incorporation_planned`,
  `acres`, zone-scope keys, and `dry_run` (field_work is a dry-run domain). Required
  alternatives `registry.ts#REQUIRED_TOOL_ARGS.apply_lime`.
- **Registration / availability:** one entry; `TOOL_REGISTRY#TOOL_BY_NAME` throws on
  duplicate; `normalizeToolArgKeys` mirrors snake→camel aliases before invoke.
- **Handler:** `tools/registry-work-order-lime.ts#createLimeWorkOrder` — field lookup,
  catalog product check, rate/acres validation, inventory reservation check, spreader
  gate, pH ceiling, `createOperationWorkOrder(kind:'lime_soil')`, activation, disclosure.
- **Engine mutation:** `crop-operations.ts#applyLimeWorkOrder` consumes `t` lots,
  calls `applyLime` with the effective rate, stamps `field.lime` and posts the ledger.
  Zoned fields settle through `crop-zone-commit.ts:1369-1387` →
  `spatial-nutrients-spray-health.ts#applyLimeToZones`.
- **Scheduler/Night caller:** `crop-completion.ts#applyCropWorkOrderCompletion:1763-1764`
  dispatches `lime_soil`; `machine-capability.ts:716-...` re-checks the bound kitted
  spreader at dispatch so a bare tractor cannot execute the order.
- **Persisted state & invariants:** `state/invariants.ts:962-990,1022-1033` validates
  `lime_soil` effect shape, positive `tonsPerAcre`, and `hopperLoads >= 1`;
  `invariants-foundation.ts:68-72,831-837` validates `LimeIncorporationState.status`,
  optional applied date, spreader id, boolean `incorporationPlanned`.
- **Observation/alert:** `tools/registry/observe.ts:1093-1124` publishes lime status,
  spreader id and staleness; `recommend_lime` and `get_field_status` publish rates.
- **Ledger/NAV settlement:** balanced `fertilizer`/`inventory` posting at completion;
  consumed inventory lowers NAV assets, fertilizer expense lowers cash exactly once.
- **Evidence class:** source-verified. Committed-artifact `docs/reference/tools/field-work-7.json`
  pins the advertised schema; no runtime probe.

## Notes / open items

- **L-1 (Medium):** the pending-incorporation state and its live till caller are both
  real, but the incorporation credit is a fixed 20% step toward pH 6.8 with no stored
  rate. A minimum-rate surface pass plus one till gets nearly the same step as a full
  rate; a 2 t/ac surface+till reaches only ~50% of the way to neutral, not the "full
  credit" claimed in `lat.md/crops.md:140` and `lat.md/crops.md:19`.
- **L-9 (Low):** booking disclosure floor differs from settlement (see matrix).
