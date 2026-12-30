# Stage 8 — Interaction with the enterprise it serves

## What was checked

- **Control Night (source-derived).** With no automation asset, no enabled
  rule and no `extendedSystems.power` seam, the automation path of
  `runNightAutomations` is a no-op: `chargeAutomationAnnualMaintenance` returns
  `state` when there are no assets; `chargeAutomationLabourNight` returns
  `state` when `assetCount === 0`; both asset loops are skipped; and
  `advancePowerNight` calls `applyPowerAvailabilityBucket`, which returns
  `state` unchanged when there is no power seam. The helper Night passes
  (`advanceInfrastructureNight`, `advanceDrainageNight`,
  `advanceWasteInspectionNight`) are no-ops without their respective seams.
  So a control Night leaves state unchanged (no camera-driven delta).
- **Named downstream read.** `theftNight` (`finance/transfers-night.ts:198`)
  is the consumer of the camera's persisted effect: it reads
  `theftDeterrenceFactor(next)`, which reads `installedSecurityCameras(next)`
  and multiplies by controls, fresh patrol (0.9) and exposure.
  - With a serviced, powered camera and no controls/patrol, the factor is
    `0.25`; the low-severity theft base of 2,500¢ becomes 625¢, a 1,875¢
    reduction. The `THEFT_LOSS` notice and ledger memo record the arithmetic.
  - Without a camera (or with condition 0, or unpowered), the factor is 1.0
    and the full 2,500¢ loss is posted (subject to cash cap / uncovered
    obligation).
- **Failure is not silent.** A worn-out camera produces
  `AUTOMATION_RULE_ADVISORY` (worn-out text with `service_automation`) and an
  `AUTOMATION_ASSET_WORN_OUT` alert; an unpowered camera produces
  `POWER_UNAVAILABLE` (enabling `refuel_generator`) and appears in
  `pausedAutomation`. `installedSecurityCameras` returns 0 in both cases, so
  the enterprise's theft loss is not reduced and the loss is charged.
- A camera with no rule still deters (SC-M1): `installedSecurityCameras` does
  not consult `boundAssetIdsForRules`, so the "rule is authoritative" claim in
  `lat.md/scheduler.md` does not hold for the camera's theft effect; the
  enterprise is *served* in that case but for free.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | none directly; `get_security_status` (`farm-security.ts:122`) and observation read the seams |
| Provider schema | `get_security_status` read-only; `siteId` not exposed (SC-M4) |
| Availability | phase `*` for reads; Night for settlement |
| Handler | `theftNight` reads `theftDeterrenceFactor`; no tool input |
| Engine mutation | ledger `losses`/`cash` posting, optional uncovered obligation, `notices` |
| Scheduler / Night caller | `createFinanceSystem` → `theftNight` (`finance-system.ts:171`) |
| Persisted state | `extendedSystems.security` (controls/patrol), `automationAssets`, `ledger`, `finance.cashCents` |
| Invariants | ledger/cash invariants; `assertAutomation` on rules |
| Observation / alert | `THEFT_LOSS`, `AUTOMATION_RULE_ADVISORY`, `POWER_UNAVAILABLE`, `securityAlerts`, `securityStatusView` |
| Ledger / NAV | losses / cash (capped), uncovered obligation; NAV cash falls by loss |
| Exact source symbol | `theftDeterrenceFactor`, `theftDeterrenceBreakdown`, `theftNight`, `installedSecurityCameras` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Control Night no-op | `automation.ts:565-900` (guards), `power-system.ts:252-266` | source-verified |
| Downstream consumer of the factor | `transfers-night.ts:226-228` | source-verified |
| Loss values by severity | `transfers-night.ts:220-225` | source-verified |
| Worn/unpowered camera → full loss + alerts | `automation-assets.ts:354`, `automation.ts:764-826` | source-verified |
| Unbound camera still deters (SC-M1) | `farm-security.ts:508`, `automation-assets.ts:354` | source-verified |
| Theft event once per year on a seeded day | `events.ts:784-801` | source-verified |

## Economic input note

The catalog's `theft` event has `annual_probability: 0.05`, but
`events.ts:801` triggers `isTheft` on any positive probability at the seeded
`theftDay` instead of rolling tick-by-tick; with severity `low` this yields
one 2,500¢ base loss per year. This bounds the camera's cash benefit at
~1,875¢/yr unless another event source produces a medium/high theft. Scoped
note: not a camera defect, but it is the seam the camera is priced against.

## Outcome

**Partially functional** — the live consumer exists and the failure is
visible; rule binding is not authoritative for the deterrence seam (SC-M1).

