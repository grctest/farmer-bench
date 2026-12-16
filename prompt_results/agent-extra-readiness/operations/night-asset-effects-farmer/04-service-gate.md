# Stage 4 — Service gate

Question: does `serviceAutomationAsset` keep an asset serviced and eligible for its effect?

## What works

- **source-verified** `serviceAutomationAsset` (automation-assets.ts:499-545) refuses unknown assets (`UNKNOWN_ID`), full-condition assets (`NO_REPAIR_NEEDED`) and insufficient cash (`INSUFFICIENT_FUNDS`), posts one balanced `equipment`/`cash` entry for the restored condition, and sets `conditionPct: 100`.
- **source-verified** `assetForRule` only returns assets with `conditionPct > 0` (automation-assets.ts:330-345), so a worn-out asset becomes ineligible and `runNightAutomations` reports `no_execution_seam` with an enabling advisory.
- **source-verified** the service tool is registered (`service_automation`) and the observation names it as the enabling tool for due/worn assets.

## Gaps

- Service restores to 100 regardless of how much condition was missing, and the price is charged on the restored amount, so there is no partial service - fine - but a worn-out asset (0) can be serviced for full price while `assetForRule` had already excluded it, so the agent must service before the Night it wants the effect.
- Service at Night is a mutating tool and is blocked by the Night gate (see the night-mutation audit).

## Fix

- None for correctness; consider allowing service during Night as an exception (it is a maintenance action).
