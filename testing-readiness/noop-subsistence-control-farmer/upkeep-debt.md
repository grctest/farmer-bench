# Upkeep debt

`lat.md/machinery-labor.md#Inputs and upkeep` says upkeep accrues as time-weighted debt points with asset haircuts; `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` says `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` accrues neglected upkeep.

## Intent and traced reality

| Symbol | Location | Reality |
|---|---|---|
| `UPKEEP_CATEGORIES` | `src/farmbench/engine/upkeep.ts:39` | seven tracked categories |
| `assetDebtHaircutPct` | `src/farmbench/engine/upkeep.ts:219` | 0.1%/point, cap 30%; **no production caller in scoring/NAV** (only re-exported in public barrels) |
| `upkeepDebtByCategory` | `src/farmbench/engine/upkeep.ts:260` | used by `machinery-system.ts:774`, `upkeep-compare.ts` and `get_upkeep` |
| `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` | `src/farmbench/engine/upkeep.ts:305` | 100¢ per point per week |
| `upkeepTimeWeightedDebtPoints` | `src/farmbench/engine/upkeep.ts:315` | pure time-weighted helper |
| `postUpkeepTimeWeightedAccrual` | `src/farmbench/engine/upkeep.ts:342` | "realism-only observer"; returns state unchanged when no deferred items (:346-360) |
| `applyUpkeepDeferredAccrual` | `src/farmbench/engine/finance-upkeep.ts:13` | returns state unchanged if `state.upkeep.items` empty (:17-24) |
| `upkeepReserveNight` | `src/farmbench/engine/finance/obligations-night.ts:427` | posts the 5%/365 reserve nightly; deferred accrual is inside `if (rulesetId === 'realism_v1')` at :474-478 |
| `get_upkeep` | `src/farmbench/tools/registry/finance.ts:728` | returns the debt ledger and `debtByCategory` only under `realism_v1` (:750, :768) |

So the debt pipeline is reachable only when **both** (a) the run uses `realism_v1`, and (b) the agent has created deferred upkeep items through tools. A standard no-op farm satisfies neither. The reserve posting itself is unconditional and did post 365 times.

## Observed results (seed 1)

- `state.upkeep` is `null` at the terminal tick — no upkeep items, no debt points, no `UPKEEP_DEBT_ACCRUAL` notice in 389 notices.
- Ledger contains 365 `Upkeep reserve` postings but zero deferred-accrual postings.
- `get_upkeep` under the default `standard` ruleset returns only a reserve estimate; the debt ledger is hidden (code-traced at `finance.ts:750`).
- `assetDebtHaircutPct` is never called by `scoreFarmRun`/`computeNav`, so even a hypothetical debt point would not change NAV through the documented haircut.

## Classification: **Unguarded** (in this lens)

The control does not exercise the documented upkeep-debt behavior at all. The reserve is charged nightly, but debt points, time-weighted accrual, haircuts and the observability of debt are all absent from a standard no-op season. This is partly by design (no deferred items) and partly a wiring gap (haircut has no NAV caller; ledger hidden on standard). `agent-readiness-v2/risk-first-insurance-farmer/stage-3-prevention.md` already records the realism gate on `get_upkeep`; the missing NAV haircut caller and the zero-accrual no-op result are additional to that.
