# Stage 7 — Negative probe

**Question:** cut power or let service lapse; does the effect stop and wear avoid double-charge?

**Evidence:** source-verified. Per the operator's constraint, **no runtime probe was run in this pass**; the following is derived statically from the current source.

## What works (static)

- **Cut power, no generator.** After `report_grid_outage` (`power-system.ts#reportGridOutage`) sets `gridUp: false` with no usable generator, `powerAvailable(next)` is false and `automationLoadWithinBackup(next)` is false. Both the non-irrigation rule branch (`automation.ts:768-783`) and the bound-asset sweep (`:820-834`) record `power_unavailable`, emit a `POWER_UNAVAILABLE` notice naming `get_power_status`/`refuel_generator`/`buy_automation`, and `continue` **before** `executeAutomationAsset`. No state-changing effect and no wear are applied.
- **Cut power, irrigation timer.** The controller tuning is gated at `:574`; the water-order path emits `IRRIGATION_POWER_UNAVAILABLE` at `:635-661` and does not create the `irrigate_run` order.
- **Load above backup.** Even with a generator, `powerAvailable` requires effective kW ≥ `installedAutomationLoadKw`; over-load is refused through the same gates. `pausedAutomationAssetsForState` publishes exactly which serviced assets the outage pauses; caller: `observe-views.ts:2789`.
- **Let service lapse.** Condition 0 removes the asset from `assetsForRuleKind`/`assetForRule` and `boundAssetIdsForRules`; `useAutomationAsset` returns `undefined` for condition ≤ 0. The Night log reports `no_execution_seam` with `set_automation`/`buy_automation` advice. No effect, no wear.
- **No double wear.** `wornAssets` gives one execution per asset per Night across both loops; two rules cannot legitimately bind one `assetId` because `set_automation` rejects the conflict (`:518-530`). `executeAutomationAsset` calls `useAutomationAsset` at most once.
- **Recovery.** `refuel_generator` (`tools/registry/infrastructure.ts`) posts fuel cost and republishes the availability bucket; `service_automation` restores condition to 100; both are M/A/E tools, so they are available the next interactive phase.

## What is broken / missing for an agent

- **Repeated refusal records per asset per Night.** With one rule and one bound asset, an outage generates a `POWER-UNAVAILABLE-RULE-<ruleId>` refusal in the rule loop and a `POWER-UNAVAILABLE-ASSET-<assetId>` refusal in the asset sweep for the same asset. No `refusedAssets` dedupe exists; the execution log is noisy, though `uniqueNoticeId` keeps ids bounded.
- **The gate is inert without a power seam** (`powerAvailable` returns true when `extendedSystems.power` is absent), so the negative probe must first create that seam; an agent that never reports an outage cannot observe the gate.
- **Worn-out notice-only camera.** Because a powered camera still wears (finding F1), "letting service lapse" is the only way to stop its nightly notice-driven wear — which also removes theft deterrence.

## Fix

- Add `refusedAssets: Set<string>` to `runNightAutomations` and skip/record a single refusal per asset id per Night.
- Publish `powerSeamActive` on the status/observation surface so the agent knows whether the probe is meaningful.
- Apply the F1 fix (no wear for `notice_only`) so a serviced camera does not punish the agent for a notice.
