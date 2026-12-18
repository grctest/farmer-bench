# Stage 8 — Interaction with the enterprise it serves

**Verdict: Partially functional.** The milker is properly scoped to dairy herds at collect and at Night, but the collect gate accepts an unpowered robot (RM-08) and a herd-scoped rule does not scope an unlinked asset's effect (RM-10).

## Control Night

For an isolated state with no automation rules/assets, no power, no drainage, waste or infrastructure, `runNightAutomations` returns the input object unchanged (see stage 4). With the full opening state, other Night systems mutate their own state (infrastructure upkeep, livestock day counters), so “unchanged” is asserted for the automation seam, not the whole farm.

## What the milker serves

`autoMilking` only touches herds for which `milkableDairyHerd` is true: `dairy_cow`, `head > 0`, not past the 245-day dry-off. A milker with no lactating dairy herd returns the input state and no notes, so the asset does not wear and no false success notice is emitted. The `milkingsToday` overwrite (RM-05) is the remaining “enterprise looks served but is not” case.

## Herd and equipment gate at collect

`registry-livestock.ts` collect for `milk`:

- Requires a delivered `milking_parlor` **or** `assetForRule(state, 'set_milking', herd.id)`.
- The robot satisfies the gate even when no `set_milking` rule exists: the gate tests equipment, not the rule layer.
- With a parlor, the handler charges milking hours and the day wage, binds a milker-specialty worker where available, enforces stalls/session capacity, parlor condition, lease expiry and calibration.
- With a robot and no parlor, `milkingHours = 0`, `milkingWageHours = 0`, `boundMilker = null`: no worker is needed and no parlor wage is posted. The 1.5 h/day label is charged separately at Night as cash (`chargeAutomationLabourNight`).

## RM-08: no power check on the collect gate

`assetForRule` only filters `conditionPct > 0`; it never calls `powerAvailable`. `registry-livestock.ts` contains no `powerAvailable`/`automationLoad` reference. Therefore a milker in a grid outage with no usable generator:

- is correctly refused at Night (`power_unavailable`);
- still satisfies the collect gate and bypasses the parlor/worker/milking-hours path during the day.

The audit prompt's stage 8 requires that a milker without power cannot produce milk. Current source does not enforce that at the milk authority. Manual milking by a person is conceivable, but the code grants the *robot's* labour bypass without the robot being able to run.

## RM-10: rule scope versus effect scope

`runNightAutomations` selects the asset with `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`. For an **unlinked** asset, `assetForRule` matches any target herd. `executeAutomationAsset` then passes only `asset.linkedId` to `applyAutomationEffect`, and `autoMilking` scopes by that value. So a rule created with `herdId: H-001` can execute an unlinked milker whose effect stamps every dairy herd. The `set_automation` description says “Rules are scoped to one field or herd”; for milking, the rule's herd scope is selection-only. There is also no species validation of the rule target: a `set_milking` rule on a layer herd is accepted and silently no-ops (or stamps dairy herds if the asset is unlinked).

## Other shared gates (not milker-specific)

- Bound bulk tank: `bulkTankServiceable` else `COOLER_UNAVAILABLE`.
- Milk hold and antibiotic screen: `MILK_HOLD`, `ANTIBIOTIC_SCREEN_POSITIVE`.
- Withdrawal: `WITHDRAWAL_BLOCKED` and per-cow sale gate.
- SCC/temperature: `SCC_DUMPED`, `COOLER_FAILURE`.
- If `herd.tankMachineId` is absent, no tank is required and `tankTempC` defaults to 3 °C, so the cooler gate is lax for both parlor and robot paths. This is pre-existing shared behaviour, recorded but not attributed to the milker.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| Collect requires parlor or serviced robot | source-verified | `registry-livestock.ts` dairy mechanization gate |
| Robot path skips parlor hours/wages/workers | source-verified | `registry-livestock.ts` collect |
| Robot gate ignores power | source-verified | `automation-assets.ts#assetForRule`; `registry-livestock.ts` (no power reference) |
| Night path enforces power | source-verified | `automation.ts#runNightAutomations` |
| Effect scope is `asset.linkedId`, not rule scope | source-verified | `automation-effects.ts#scopedHerds`, `#autoMilking`; `automation.ts#executeAutomationAsset` |
| No dairy herd → no stamp, no wear | source-verified | `automation-effects.ts#autoMilking`, `#milkableDairyHerd` |
| Control Night is unchanged for the automation seam | source-verified (source-derived) | `automation.ts#runNightAutomations` |

## Findings

- **RM-08 (High)** — unpowered robot satisfies the collect gate and bypasses parlor labour.
- **RM-10 (Medium)** — rule herd scope does not scope an unlinked asset's effect; rule target species is unvalidated.
