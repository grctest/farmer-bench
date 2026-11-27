# Stage 4 — Service gate

## Question

Does `serviceAutomationAsset` keep an asset serviced and eligible for its effect, and does letting service lapse stop the effect without double-charging wear?

## Intended contract (docs)

`lat.md/scheduler.md#Capital automation` (line 61): a serviced, powered asset acts every Night; a worn-out asset stops executing until `serviceAutomationAsset` restores it. `buyAutomationAsset`'s published `annualMaintenanceCents` is the price of that restoration.

## What works

- Eligibility is service-gated in two places: `src/farmbench/engine/automation-assets.ts#assetForRule:317-330` filters `asset.conditionPct > 0`, and `#useAutomationAsset:281-304` returns `undefined` for `conditionPct <= 0`. `runNightAutomations` handles `undefined` as `no_execution_seam` (`:232-240`) or skips the asset in the continuous loop (`:267-268`).
- `--seed 1` P3 probe D tracked the natural wear trajectory across 105 nights: condition `99 → 2 → 1 → 0`; feed effects occurred on day 1 and early nights, then stopped; from day 100 (`condition:0`) onward there were no feed notices and no further wear. The suspected "under-serviced asset still applies its effect at zero condition" seam is **not present** at zero.
- Service is real and priced: P3 D called `service_automation {assetId:'AUTO-ASSET-1'}` at condition 0, observed `ok:true`, `costCents:180000` (= `annualMaintenanceCents`), a balanced equipment/cash ledger posting, and condition `0→100`. The following night wore it once to `99` and emitted a fresh execution — the asset resumed.
- Service cannot mint condition for free when cash is short: `serviceAutomationAsset:344-346` returns `INSUFFICIENT_FUNDS`.

## What is broken or missing for an AI agent

- **No service-due signal anywhere agent-visible.** P1: `get_automation_status` returns only `{assets, profiles}` and `buildObservation` has no automation slice. An agent must poll the tool and interpret a raw integer; there is no `serviceDueDay`, `wornOut` flag, or `enablingTool:'service_automation'` (finding F3).
- **Condition is binary, not graded.** A 1%-condition asset still delivers the full effect (no scaling in `autoFeed:55-118`, `autoVentilation:269-299`, etc.); only `<=0` stops it. `conditionPct` reads like a degradation metric but governs only a cutoff.
- **Service is entirely manual.** There is no automatic annual maintenance charge at a due date; `annualMaintenanceCents` is consumed only when the agent explicitly calls `serviceAutomationAsset` (stage 2). A 365-day season with a day-1 purchase and no manual service ends with both assets at condition 0 (P5).

## Fix

1. Add `serviceDueDay`, `wornOut` and `enablingTool:'service_automation'` to `get_automation_status` and the observation `automation` slice (finding F3 fix).
2. Either scale effect magnitude by `conditionPct` in `applyAutomationEffect`, or rename the field to document that it is a use-count/eligibility counter, not a performance grade.
3. Automate the annual maintenance posting at a published due day, or document explicitly that service is a manual, agent-driven obligation.

## Evidence citations

`--seed 1` P3 D `samples` (condition `99→2→1→0`, 0 feed notices on days 98–105), `service.costCents:180000`, `afterService.conditionPct:100`, `afterServiceNight.conditionPct:99`; P5 `finalCondition:0` for both assets; `src/farmbench/engine/automation-assets.ts#assetForRule:317-330`, `#useAutomationAsset:281-304`, `#serviceAutomationAsset:333-374`; `src/farmbench/engine/automation.ts:202-240`; `lat.md/scheduler.md#Capital automation`.
