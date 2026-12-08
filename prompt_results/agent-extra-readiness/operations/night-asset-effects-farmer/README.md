# The night-asset-effects farmer

Audit lens: powered, serviced automation assets apply their night effect and wear once per night. Narrow systems slice.

## Overall verdict

**Partially functional.**

The Night automation loop is real. `runNightAutomations` is called once per Night from the scheduler (`src/farmbench/engine/scheduler/index.ts:2100-2107`), resolves a serviced asset per enabled rule, checks power and backup load, applies the asset's effect through `applyAutomationEffect`, and wears the asset once through `useAutomationAsset` (`src/farmbench/engine/automation.ts:492-812`, `185-219`). A `wornAssets` set prevents a second wear or a second effect when several rules bind the same asset (`src/farmbench/engine/automation.ts:508`, `721-732`, `747-776`). Power is a real gate: `powerAvailable` returns false only when the grid is down and the generator cannot cover the installed load (`src/farmbench/engine/power-system.ts:215-224`). Service is a real gate: `assetForRule` refuses `conditionPct <= 0` (`src/farmbench/engine/automation-assets.ts:313-328`).

Gaps:

- `ruleKind` is not unique per asset kind, so a legacy rule without `assetId` can bind a different asset than intended and run the wrong effect.
- `serviceAutomationAsset` charges the annual maintenance fee without stamping the year, so the annual Night charge can bill the same asset again in the same year.
- The wear rate is a hard-coded one point, not a profile field.

## Technical result

- Exposed: yes - `get_automation_status` publishes assets, profiles, load, backup, service, alerts and security (`src/farmbench/tools/registry/operations.ts:734-779`).
- Reachable: yes - `buy_automation`, `service_automation`, `get_automation_status` are registered.
- Executed: yes - the Night loop runs from the scheduler.
- Effective: mostly - effects mutate real inventory/herd/dryer state.
- Observable/recoverable: yes - notices plus status; the structured night log needs a power seam.
- Settled/durable: yes - asset condition, rules and effects persist in state.
- Repeatable/economical: not re-probed at runtime.

## Economic result

**Not re-probed.** No seed-42 365-day run was executed (runtime not re-probed). Capital cost, maintenance, labour upkeep and effects are all priced in source, but realized return is not measured. The published scripted-year baseline is unprofitable on seeds 1-3 (`README.md:3`).

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Asset profiles | [stage-2-asset-profiles.md](stage-2-asset-profiles.md) | Partially functional |
| 3 Power gate | [stage-3-power-gate.md](stage-3-power-gate.md) | Functional |
| 4 Service gate | [stage-4-service-gate.md](stage-4-service-gate.md) | Partially functional |
| 5 Use | [stage-5-use.md](stage-5-use.md) | Functional |
| 6 Night effect | [stage-6-night-effect.md](stage-6-night-effect.md) | Partially functional |
| 7 Negative probe | [stage-7-negative-probe.md](stage-7-negative-probe.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Other documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

Re-verification against current source confirmed F15-1, F15-3, F15-4 and F15-5, corrected F15-2 (Medium -> Low), and added one new Low finding (NEW-01). Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new. Runtime not re-probed.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.
