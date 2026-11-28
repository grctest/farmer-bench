# Verification — Root-crop storage specialist

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of `lat.md/` docs and named registry/engine symbols with live-caller searches.
- **committed-artifact**: reference baseline marks seeds 1–3 unprofitable; not proof of runtime.
- **historical**: prior leads retained only where reconfirmed.
- **runtime-probed**: none (no dispatcher probe, test chain, or model provider).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F24-01 | Open (High) | `storage.ts#store_root_crop` still derives `clampCondition` from caller input, defaulting to `protected` when omitted, and persists it with no protection-specific gate; multiplier table unchanged. | **Still open (refined: default `protected`)** |
| V24-01 | Fixed | `rootHoldingWindowStatus` and `ROOT_HOLDING_WINDOW_EXCEEDED` have observation callers. | **Remains fixed** |
| Single shrink writer | Wired | `advanceStoredCropQuality` is the only root-shrink path; grain drying/bin prep not applied to root lots. | **Confirmed** |
| Root structure gate | Wired | `findOrCreateRootStructure` enforces capacity and unit compatibility for storage. | **Confirmed** (not protection-specific) |

## Claims deliberately not made

- No claim that a plant/harvest/store/sell dispatcher sequence executed successfully.
- No claim of persona profitability; economics unverified and reference unprofitable.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`; and source files `tools/registry/storage.ts`, `tools/registry/operations.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `engine/crop-quality.ts`, `engine/market-system.ts`, `engine/markets.ts`, `engine/market-sale-paths.ts`, `engine/crop-operations.ts`, `engine/harvest.ts`, `engine/application-constraints.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/scoring.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/state/invariants.ts`, `runner/dispatcher.ts`.
