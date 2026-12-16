# Verification - maintenance-shop-farmer

## Method

- Current source first (`src/farmbench`), design docs (`lat.md/`) as context, prompt notes as leads only.
- Traced: `TOOL_REGISTRY` -> `exportToolSchemas`/`providerVisibleTools` -> `availableToolsForState` -> `validateToolArgs` -> `invokeTool` -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed**. No dispatcher run, no test suite, no check chain, no provider. Probe not authorized.
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `manage_shop` provider schema lacks `quantity`, `machineId`, `hours` | source-verified (`fallbackInputSchema`, `mutationToolArgKeys`) |
| Shop repair quote basis is `fullConditionValueCents`, not the NAV-gain basis | source-verified (`shop.ts#openRepairJob`) |
| Completed jobs are retained while `assertShopState` caps total jobs at 12 | source-verified |
| `runScheduledMaintenance` clears `outOfService` without touching `readyTick` | source-verified |
| `settlePivotFireExposure` writes structure condition directly | source-verified |

## Not proved

- Dispatcher-level success/failure of each `manage_shop` action (runtime).
- Actual NAV delta from a repair in a live run.
- Profitability of any maintenance policy on any seed.

## Minimal probe (if later authorized)

Fixed seed 1, realism ruleset: open 13 shop jobs over the season and complete them, then open one more - current code should fail the tick invariant; with the MSH-14 fix it should succeed. Record the machine's condition, quote, and NAV before/after one repair to measure MSH-16.
