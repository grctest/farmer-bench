# 105 Stage 4 — Shared asset

Question: is the cooler/generator debited once per use across all three enterprises, with wear, fuel and power following the same state?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | Automation assets via `buy_automation`/`set_automation`/`get_automation_status` (lat scheduler#Capital automation); generator install also via infrastructure registration | Pass |
| Reachable | Purchase gates on enterprise scale, rejects duplicates before cash (`automation-assets.ts#buyAutomationAsset`, lat machinery-labor#Automation and energy entities) | Pass |
| Executed | Night: `runNightAutomations` → `executeAutomationAsset` (`automation.ts:192-226`): effect first, wear (`useAutomationAsset`, condition−1) only if work was done, **once per asset per Night** however many rules bind it; unbound asset records `no_enabled_rule`, rule without asset `no_execution_seam` | Pass |
| Effective | One asset state (`conditionPct`, fuel in single `power` seam) serves all bound rules/enterprises; generator fuel burns once per carried outage night (`power-system.ts:342-415`), not per enterprise. Cooler-class effects (dairy tank, flower cooler) read the same persisted working/capacity state in observation (`observe-views.ts:2632-2642`) | Pass at farm level |
| Observable | Executions published as `AUTOMATION_EXECUTED` notices (scheduler/index.ts:2048-2072); condition alerts name `service_automation` | Pass |
| Settled/durable | Wear persists on the single asset; servicing restores it once (`serviceAutomationAsset`) | Pass |
| Repeatable | Second night re-executes/re-wears the same asset; three enterprises' rules cannot triple-wear it in one night | Pass (runtime not probed) |

**Gap (part of F105-01, Medium):** "debited once" holds at farm level, but no posting attributes the night's wear/fuel/labour to an enterprise or work order. `chargeAutomationLabourNight` posts one generic `Automation labour upkeep` entry (`automation.ts:235-255`); generator fuel posts one generic entry (`power-system.ts:359-372`); `postWorkOrderCosts` memo is `${order.id} costs` only (`scheduler/index.ts:1939`). Per-enterprise cost accounting is therefore impossible from persisted state.

**Stage verdict: Functional at farm level (source-verified); allocation fails stage-5 requirement → F105-01. Runtime not re-probed.**
