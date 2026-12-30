# Gate 6 — Observable and actionable

Verdict: **Partially functional**.

Pumpkin-specific frost, bloom-spray, water-stress, handling and pollination observations exist and name registered tools. Planting-deadline, harvest-window and holding-expiry disclosures are missing or gated behind a crop history, and one refusal names a phantom tool.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_storage_status`, `get_crop_guide`, `get_programs`. |
| Handler | `buildObservation` (`engine/observe.ts`), `fieldDecisionProjection` (`engine/observe-alerts.ts`), storage slice (`observe-views-slices.ts`). |
| Engine mutation | Observation-only; no state mutation. |
| Scheduler / Night caller | The observation is rebuilt each round and at day close from persisted state. |
| Persisted state read | `cropStand` (`stage`, `frostDamagePct`, `waterStressKyStage`, `etDeficitFactor`, `qualityHistory`), `fieldHistory`, `inventory[].storageQuality`, completed spray work orders. |
| Observation / alert | Present: `crop:pumpkin_frost` (`harvest_field`, fires at ≥10%), `crop:bloom_drift` (`spray_field`), `crop:water_stress` (`get_soil_report`), `crop:handling_risk` (`process_harvest_lot`), pollination plan (`manage_bees`). `get_storage_status` shows `produceHoldingWindowStatus`. |
| Missing | No pumpkin planting deadline for a bare field (`plantingWindowDeadlines` iterates `cropIdsForField` = zones/history only); no Oct 1–20 harvest-window deadline; no holding-temperature or holding-expiry alert; no failed-stand alert. |
| Recovery action | Each alert names a registered tool except the no-contract refusal (`sign_forward_contract` is not in `TOOL_REGISTRY`). |
| Buyer / disposal gate | `settledLotPriceCents` refusal carries `enablingTool: 'sign_forward_contract'` (phantom). |
| Ledger / NAV settlement | Observation-only; advisory rows carry `settlementInput: false`. |
| Source symbols and evidence class | `engine/observe-alerts.ts` (pumpkin frost at ~1860, bloom drift ~1885, handling ~1815); `engine/observe.ts#buildObservation`; `tools/work-order-planning.ts#plantingWindowDeadlines`; `tools/registry/observability.ts#get_storage_status`; `engine/market-sale-paths.ts#noContractRefusal` (source-verified). |

## Enabling-tool integrity

- `noContractRefusal` (market-sale-paths) and two `observability.ts` hints name `sign_forward_contract`, which is not registered (only `sign_marketing_contract` and `sign_specialty_contract` exist). `ENABLING_TOOL_NAME_ALIASES` does not map it. An agent following the hint gets `UNKNOWN_TOOL` (F-03).
- The generic `crop:frost` alert compares `stand.frostDamagePct` (stored as percent 0–100 by `agronomy.ts:2011`) against `0.2` and multiplies by 100 for display, so a 0.3% injury reads as "30% frost injury" (F-15).

**Verdict: Partially functional.**
