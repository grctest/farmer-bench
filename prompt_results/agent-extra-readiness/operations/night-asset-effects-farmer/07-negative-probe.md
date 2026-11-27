# Stage 7 — Negative probe

Question: cut power or let service lapse — does the effect stop and wear avoid double-charge?

## Power cut [runtime-probed]

`state.ts` set `extendedSystems.power = { gridUp: false, generatorKw: 0, fuelL: 0 }` with one serviced camera and one enabled rule. `runNightAutomations` returned executions:

```
{ ruleId: 'r1', kind: 'security', applied: false, reason: 'power_unavailable' }
{ ruleId: 'asset:cam1', kind: 'security_camera', applied: false, reason: 'power_unavailable' }
```

Source: `automation.ts:445` (irrigation), `:545-559` (rule), `:599-613` (asset sweep). Power therefore stops the effect for powered assets.

## Service lapse [source-verified + probe]

`assetForRule` (`automation-assets.ts:294-309`) requires `conditionPct > 0`. `state.ts` showed `useAutomationAsset` decrementing 100→99; repeated unserviced Nights would eventually reach 0 and the asset would drop out of `boundAssetIdsForRules` (`automation-assets.ts:318-332`). `serviceAutomationAsset` restored 100 after payment, re-enabling it. A 365-day lapse-to-zero sequence was **not** driven through tools in this audit; that part is source-verified only.

## Double-charge [runtime-probed]

Two rules bound to one powered camera in a single Night → one wear charge (condition 99), second execution refused as `asset_already_executed_tonight` (`state2.ts`). Direct double invocation of `useAutomationAsset` → 98, confirming dedup is a caller responsibility that the live Night path does implement.

## What is broken

Refusals are recorded in `AutomationExecution.reason` but the scheduler converts **all** executions into `AUTOMATION_EXECUTED` notices (`scheduler/index.ts:1865-1877`), so an agent watching notices sees "executed" even for `power_unavailable` and `asset_already_executed_tonight`. This is F3.

## Fix

Emit only `applied === true` as `AUTOMATION_EXECUTED`; emit refusals with their own codes (`POWER_UNAVAILABLE` already exists in `automation.ts:555,609`), and add a `get_automation_status` field `lastNight: { executed, refused, reasons }`.
