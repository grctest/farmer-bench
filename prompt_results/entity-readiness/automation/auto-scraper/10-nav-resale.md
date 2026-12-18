# Stage 10: NAV, resale and repeatability

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `sell_automation` is registered, but its refusal at zero condition names no recovery tool (AS-F15). |
| Reachable | PASS | `sell_automation` is `M/A/E` with no predicate. |
| Executed | PASS | Handler routes to `sellAutomationAsset`, which posts and removes the asset. |
| Effective | PASS | Proceeds = capital x condition/100, matching the holding NAV mark exactly; the asset is removed and generator power is cleared when applicable. |
| Observable and recoverable | PARTIAL | Sale publishes proceeds and condition; a refused sale does not name `service_automation`. |
| Settled and durable | PARTIAL | NAV counts the asset once in its own bucket, but the optional power-continuity write-down is applied un-haircut in the forced basis where the asset is already at a 0.6 haircut (AS-F10). |
| Repeatable and economical | NOT VERIFIED | Second-season persistence is source-evident but no second season was run. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | `sell_automation` (`operations.ts` 766-816, hand-written schema with `assetId`). |
| Registration / availability | Order 76.5, `M/A/E`, no predicate. |
| Handler / engine | `sellAutomationAsset` (`automation-assets.ts` 552-619): unknown id -> `UNKNOWN_ID`; proceeds = round(capital x condition / 100); <= 0 -> `PRECONDITION_FAILED`; posts `cash` debit / `equipment` credit; removes the asset; clears generator kW/fuel/auto-transfer if a generator is sold; re-derives the power-availability bucket. |
| NAV asset | `scoring.ts#automationCapitalCents` (349-359) = sum of profile capital x condition / 100; added to `sums.automation` (816) and to `automationAssets` in `assembleNav` (904, 963). |
| Haircuts | Holding (`RAW_HAIRCUTS.automation`) 1; forced (`FORCED_LIQUIDATION_HAIRCUTS.automation`) 0.6 (`scoring.ts` 1066, 1098). |
| Cross-checks | Not inside `machinery` or `structures`; the `equipment` ledger account is not a NAV bucket; `terminalSettlementPayout` maps automation into `equipment` recoveries once (`scoring.ts` 1726). |
| Power-continuity overlay | `environmentalQualityBreakdown` powerContinuityCents = -round(automationCapital x (1 - availability)) (`scoring.ts` 680-687), priced inside `environmentalQuality` whose forced haircut is 0 (1073), while the automation bucket itself is haircut to 0.6. |
| Persistence across seasons | `automationAssets`, `conditionPct`, `lastMaintenanceYearIndex` and `automation.rules` live on `ExtendedSystemsState`/`AutomationState` and are never reset by the year rollover. |
| Evidence class | source-verified. |

## Entity-specific checks

- **Posting once.** The purchase posts equipment/cash once (stage 2), the annual fee posts once per asset-year (day-1 stamp, stage 12), service posts once per call, and the sale posts once and removes the asset. No bucket is duplicated with structures or machinery.
- **Resale basis equals the holding NAV basis** (capital x condition), unlike machinery where the as-of sale quote is lower than NAV. `AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetResale` is true and there is no reassignment tool (`automation-assets.ts` 758-763).
- **Forced basis.** The automation bucket takes the 0.6 haircut; the power-continuity overlay is computed on the un-haircut capital and subtracted at full value. At availability 0 the two contributions are +0.6C and -C, i.e. -0.4C (negative). At availability a the combined figure is C(a - 0.4), negative for a < 0.4. The structure-condition write-down is explicitly re-scaled by the structures haircut to avoid the same class of error (`scoring.ts` 925-935); the power overlay is not. This is basis inconsistency, not a second asset (AS-F10).
- **Second season.** Nothing resets condition, the maintenance stamp or rule binding at the year boundary, so a second season would start with the persisted asset. This is source-evident but was not run.
- **Sell at zero condition** is refused with no enabling tool; the only recovery is `service_automation`, which itself needs cash (AS-F15).

## Findings

- [AS-F10](findings-and-fixes.md#as-f10-medium-power-continuity-write-down-is-not-haircut-adjusted-in-the-forced-basis) - forced NAV can price the automation contribution below zero on an outage.
- [AS-F15](findings-and-fixes.md#as-f15-low-refusals-omit-actionable-enabling-tools) - zero-condition sale and cash-short service name no next step.

Back to the [pack index](README.md).
