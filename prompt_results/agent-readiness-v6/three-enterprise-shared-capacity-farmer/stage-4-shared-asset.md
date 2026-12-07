# Stage 4 - Shared asset

The cooler or generator is debited once per use across all three enterprises, with wear, fuel and power following the same state.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Power state and assets in `src/farmbench/engine/power-system.ts`; automation assets in `automation-assets.ts`. |
| Reachable | pass | `generatorUsable` / `powerAvailable` read the shared `extendedSystems.power` (`power-system.ts:132,215`). |
| Executed | pass | One Night burn per carried outage night: `advancePowerNight` posts a single utilities/cash entry (`power-system.ts:342-381`). |
| Effective | partial | The debit happens once at farm level, but it is not split across the enterprises that consumed the power. No `enterpriseId` reaches `postLedgerEntry`. See F105-01. |
| Observable | pass | Fuel level, low-reserve and exhausted notices (`power-system.ts:95,382-394`). |
| Settled | pass | `generatorFuelL` is decremented from the same persisted state every enterprise reads. |
| Repeatable | pass | Fuel is finite; load is `installedAutomationLoadKw` across all assets (`power-system.ts:155-162`). |

## Full trace

- Public tool / action: `buy_automation`, `refuel_generator`, outage event, cooler use.
- Handler: `advancePowerNight`, `generatorUsable`, `installedAutomationLoadKw`.
- Engine mutation: fuel decrement and ledger post (`power-system.ts:353-380`).
- Scheduler / Night caller: Night chain.
- Persisted state / invariants: `generatorKw`, `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`.
- Observation / alert: reserve/exhausted notices.
- Ledger / NAV: single utilities debit / cash credit (`power-system.ts:356-372`); NAV availability factor (`power-system.ts:175-195`).
- Source symbol: `power-system.ts#advancePowerNight`, `#installedAutomationLoadKw`.
- Evidence class: source-verified for generator fuel; the cooler-specific debit path was not traced in this audit.

## Notes

- Because fuel/wear post once at farm level, the three enterprises share a correct farm total but no per-enterprise split (F105-01).
