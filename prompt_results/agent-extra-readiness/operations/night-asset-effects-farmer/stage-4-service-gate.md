# Stage 4 - Service gate

`src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (`automation-assets.ts:530-571`), exposed as `service_automation` (`src/farmbench/tools/registry/operations.ts:746`).

## How service interacts with eligibility

- Worn-out assets (`conditionPct <= 0`) are excluded from rule resolution: `assetsForRuleKind` filters `conditionPct > 0` (`automation-assets.ts:349-358`) and `assetForRule` only looks at those (`:372-405`).
- The same exclusion drives `installedAutomationLoadKw` (`power-system.ts:159-166`) and `generatorUsable`'s transfer-switch check (`:147-155`).
- `serviceAutomationAsset` charges the profile's `annualMaintenanceCents`, posts it to `equipment`/`cash`, and sets `conditionPct: 100` (`automation-assets.ts:536-568`). It refuses `UNKNOWN_ID` and `INSUFFICIENT_FUNDS`; the tool refuses `NO_REPAIR_NEEDED` at 100 (`operations.ts:755-763`).
- Annual maintenance is separately charged once per asset per crop year at day 1 (`chargeAutomationAnnualMaintenance`, `automation-assets.ts:469-528`), stamped with `lastMaintenanceYearIndex`.

## What works

Service restores eligibility for the next Night pass, does not double-charge within a year (year stamp), and is priced from the same profile as the annual fee.

## What is missing

- Service costs the full annual fee at any condition below 100, so repairing at 99% is priced like a full overhaul (F3).
- The service-due deadline `serviceDueDay = day + (conditionPct - 10)` assumes the asset runs every night (`automation-assets.ts:668-710`); an idle unbound asset never wears, so the published deadline is optimistic even though it is labelled as such (F4).
