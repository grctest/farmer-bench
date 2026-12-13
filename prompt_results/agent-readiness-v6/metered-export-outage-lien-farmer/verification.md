# Verification - metered-export-outage-lien farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified** against current `src/farmbench`.

## Verified (source-verified)

- One settlement handler for `sell_power_export` and `settle_power_export`, caller price/kWh ignored (`src/farmbench/tools/registry/diversification.ts`; `src/farmbench/engine/power-system.ts#powerExportQuoteCents`, `#settlePowerExport`).
- Meter credits from `settleEnergyContracts` and the bounded standalone helper only (`src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`; `src/farmbench/engine/power-system.ts#creditPowerExportMeter`, `#standalonePowerSurplusKwh`).
- Outage event → `reportGridOutage`/`reportStormGridOutage`, incident handoff and notices (`src/farmbench/engine/events.ts`; `src/farmbench/engine/power-system.ts`; `src/farmbench/engine/emergency-response.ts`).
- Night countdown, fuel burn and ledger posting (`src/farmbench/engine/power-system.ts#advancePowerNight`; `src/farmbench/engine/automation.ts#runNightAutomations`).
- Automation skip on unavailable power and cold-chain warming (`src/farmbench/engine/automation.ts`; `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`).
- Lien guard shared by both export names; pledge/payoff/release markers (`src/farmbench/engine/lender.ts#lienSaleGuard`, `#recordCollateralPledge`, `#recordLienPayoff`, `#recordLienRelease`; `src/farmbench/tools/registry/finance-credit.ts`).
- NAV structure bucket and forced-liquidation haircuts (`src/farmbench/engine/scoring.ts#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`).

## Not verified

- Any runtime outage window, fuel balance, export credit, lien release sequence or NAV figure.
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Economic viability of conversion capital versus export revenue and outage losses.

## Queries used

- `grep "sell_power_export|settle_power_export"` across `src/farmbench`.
- `grep "installGenerator|powerAvailable|generatorUsable|gridUp"`.
- `grep "advancePowerNight"`, `grep "creditPowerExportMeter|creditStandalonePowerSurplus"`.
- `grep "power_outage"` in `events.ts` and callers.
- `grep "lienSaleGuard|release_lien|pledge"` in `lender.ts`/`finance-credit.ts`.
- Direct reads of the cited files and `lat.md/enterprise-economics.md`.

## Environment limitations

None. No Input/output error was encountered.
