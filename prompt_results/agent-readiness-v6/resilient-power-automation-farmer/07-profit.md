# Stage 7 - Profit

## Scope

Reconcile automation capital, service, fuel, protected yield, avoided shrink, cash
and NAV across repeated outages and a no-backup control; separate uptime support
from persona economics.

## Source-verified reconciliation mechanisms

| Flow | Mechanism | File:symbol | Evidence class |
| --- | --- | --- | --- |
| Automation capital | purchase debits `equipment`, credits `cash`; NAV carries condition-scaled residual | `engine/automation-assets.ts#buyAutomationAsset`; `engine/scoring.ts#automationCapitalCents` | source-verified |
| Annual maintenance | Night charges the profile annual fee once per asset/year | `engine/automation-assets.ts` maintenance pass; `engine/automation.ts:514` | source-verified |
| Service | repair to 100% condition at the annual fee | `engine/automation-assets.ts#serviceAutomationAsset` | source-verified |
| Fuel | each carried outage night burns whole litres at the delivered fuel price; refuel posts the same price | `engine/power-system.ts#advancePowerNight`; `tools/registry/infrastructure.ts` (`refuel_generator`) | source-verified |
| Protected yield | an irrigation timer creates an `irrigate_run` order only when the field is below threshold and power/backup load allow; water is delivered when the order completes | `engine/automation.ts#runNightAutomations` | source-verified |
| Avoided shrink | failed `grain_bin`/`silo`/`flower_cooler` raise Night spoilage; a working dryer controller can run only with power | `engine/infrastructure-assets.ts#failedStorageSpoilageFactor`; `engine/drying.ts#grainNightShrinkLoss` | source-verified |
| No-backup control | with no generator, `powerAvailable` is false during an outage and every automation rule reports `power_unavailable` with a notice | `engine/power-system.ts#powerAvailable`; `engine/automation.ts:590-615`, `:714-729` | source-verified |
| Generator sale | removes the asset and pays its residual, but leaves the power seam's kW/fuel/autoTransfer | `engine/automation-assets.ts#sellAutomationAsset` | source-verified |

## Repeated outages

With a fuelled, serviced generator the farm keeps load covered and pays fuel per
carried night. Without backup, the same outage skips irrigation and dryer work and
can increase shrink. The generator also carries a fixed 160,000c/year maintenance
charge plus 2,800,000c capital, so the break-even depends on the value of protected
yield and avoided shrink - neither of which was measured.

The buy-then-sell path at full condition returns the capital while keeping the
generator capability (PA39-H1), so the source economy is distorted: the control arm
can obtain backup power without retaining the capital cost.

## Verdict

- **Technical support:** partial - fuel, maintenance, service and NAV postings are
  real and once-keyed; the generator sale/power mismatch undermines the capital
  accounting.
- **Economic viability:** **not established**. No fixed-seed 365-day run was
  executed, so neither the uptime payoff nor the persona profit is claimed. A future
  probe must record seed, ruleset, opening scenario and horizon and compare backup
  versus no-backup arms.
