# Stage 7 - Profit

**Verdict: Uptime mechanics are source-supported; persona economics are not verifiable without an authorized run.**

Every uptime decision has a ledger consequence: automation capital and annual maintenance are debited to equipment/cash, generator fuel is debited to utilities/cash per carried outage night, repairs are debited when performed, and asset residuals stay on NAV (with a forced-liquidation haircut). Protected yield and avoided shrink are second-order and cannot be quantified from source alone.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Effective | capital cost | `buyAutomationAsset` equipment debit / cash credit (`automation-assets.ts:194-210`) | source-verified |
| Effective | annual maintenance | `chargeAutomationAnnualMaintenance` called by `runNightAutomations` (`automation.ts:510`) | source-verified |
| Effective | outage fuel cost | `advancePowerNight` utilities debit / cash credit (`power-system.ts:397-416`) | source-verified |
| Effective | refuel cost | `refuel_generator` fuel expense / cash (`infrastructure.ts:786-800`) | source-verified |
| Effective | protected operations | `powerAvailable` gates automation, herd work, security and diversified enterprises (`automation.ts:525-770`, `herd-work.ts:597`, `farm-security.ts:207`, `diversified-enterprises.ts:1095`) | source-verified |
| Effective | avoided shrink | `failedStorageSpoilageFactor` (`market-system.ts:642`) | source-verified |
| Settled | NAV includes automation residual, sensors and liabilities | `automationCapitalCents`, `sensorCapitalCents`, `assembleNav` (`scoring.ts:372-407`, `:848-1030`) | source-verified |
| Durable | invariants across tick/year | `assertStateInvariants`, `assertInfrastructureState` | source-verified (existence) |
| Reconcile | repeated outages vs no-backup control | structurally possible (outage bounded 30 nights, refuel path, fuel exhaustion alert); not measured | not re-probed |
| Runtime | P&L for seed 42 | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Backup keeps automation running while grid is down | `powerAvailable` (`power-system.ts:236-247`), gates in `automation.ts` | source-verified |
| Fuel is the recurring outage cost | `generatorNightFuelLitres` + `fuelDeliveryCostCents` (`power-system.ts:349-361`, `:397-416`) | source-verified |
| Assets have residual value and a haircut | `automationCapitalCents` (`scoring.ts:372`), `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6` (`:1085-1110`) | source-verified |
| Power availability can haircut automation NAV | `powerContinuityCents` (`scoring.ts:717-723`), opt-in bucket | source-verified |
| Profit for this persona is unestablished | no run | not re-probed |

## Gaps

- Economic result: **not verifiable**. A no-backup control versus repeated-outage arm was not run. The readout drift (P-39-03) also makes fuel planning less trustworthy than the underlying burn model.
- Neither seed 1 profitability nor generic reference profitability would establish this persona's viability.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
