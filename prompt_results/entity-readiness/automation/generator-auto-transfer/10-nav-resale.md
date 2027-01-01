# 10 — NAV, resale and repeatability

## Scope verdict

**Fully functional (source-verified)** for NAV and persistence; Low findings
F-04 and F-05 on resale bookkeeping.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Capital in equipment NAV once | Pass | source-verified | `scoring.ts#automationCapitalCents` line 376 → `sums.automation` |
| Forced-liquidation haircut 0.6 | Pass | source-verified | `scoring.ts` line 1177 `automation: 0.6` |
| Not double-counted with structures/power | Pass | source-verified | separate `automationAssets` bucket; structures excludes it |
| Maintenance/labour post to cash once | Pass | source-verified | `chargeAutomationAnnualMaintenance` (stamp), `chargeAutomationLabourNight` (once key) |
| Resale tool exists | Pass | source-verified | `sell_automation` (`operations.ts` line 831) |
| Sale proceeds condition-scaled | Pass | source-verified | `sellAutomationAsset` line 602 |
| Second season persists condition/rule | Pass | source-verified | no year-boundary clearing of `automationAssets`/`automation` |
| Ledger book value fully retired | **Fail** | source-verified | F-05: equipment account stranded |

## Trace

- **NAV:** `automationCapitalCents` sums
  `round(profile.capitalCents * conditionPct / 100)` across installed assets.
  The raw sum becomes the `automationAssets` nav bucket; the holding basis uses
  factor 1 and the forced-liquidation basis uses 0.6. The `equipment` ledger
  account is not itself a NAV bucket, and there is no `power` NAV bucket; the
  only power-related NAV effect is the opt-in
  `environmentalQuality.powerContinuityCents` write-down of automation capital
  when `availability < 1`. No double counting.
- **Cash and settlement:** purchase debits `equipment` 2.8M / credits cash;
  annual maintenance debits `utilities` 160,000 / credits cash (once per asset
  per year, prorated after install day); labour upkeep debits `labor` 180/day /
  credits cash (once key per day); fuel debit on carried nights; service debits
  `equipment` / credits cash.
- **Resale:** `sell_automation` (`operations.ts` line 831, phase `M/A/E`,
  schema `assetId`) calls `sellAutomationAsset` (`automation-assets.ts` line
  602):
  - proceeds = `round(capitalCents * condition / 100)`;
  - posts `cash` debit / `equipment` credit for proceeds;
  - removes the asset from `automationAssets`;
  - for `generator_auto_transfer`, rebuilds `power.generatorKw` and
    `generatorFuelL` from any remaining transfer-switch assets and infrastructure
    generators, and sets `autoTransfer` to true if any generator source remains;
  - `proceedsCents <= 0` returns `PRECONDITION_FAILED`.
- **Second season:** `automationAssets` and `automation.rules` persist in
  `extendedSystems` / state with no year-rollover erase. `installedYearIndex`,
  `installedDay`, `conditionPct` and `lastMaintenanceYearIndex` survive; the
  first Night of year 1 charges the annual maintenance again because the stamp
  equals the prior year index.
- **Invariants:** `assertLeverageState` runs for every tick and snapshot via
  `assertStateInvariants`; it validates asset cap, kind, condition and
  maintenance stamp.
- **Observation:** `get_nav_breakdown` exposes `automationAssets` (via
  `observability.ts`), and `get_automation_status` exposes `assets`/`profiles`.

## Findings

- **F-04 (Low):** caller-supplied `linkedId` persisted on farm-wide kinds.
- **F-05 (Low):** selling below 100% condition credits only proceeds to
  `equipment`, leaving the un-recovered book value stranded in the account
  (matching machinery sales use `equipment_disposal_loss`).

**Post-implementation (2026-12-30):** F-04 and F-05 are implemented and
verified; farm-wide links are sanitized and resale retires the full equipment
basis with the disposal loss posted. See
`findings-and-fixes.md#Implementation status`.
