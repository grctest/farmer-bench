# Stage 10 — NAV, resale and repeatability

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Purchased automation capital is in the `equipment` ledger account and is not separately summed into NAV | `automation-assets.ts#buyAutomationAsset`; `scoring.ts#computeDetailedNav` (no `equipment` account bucket) | source-verified |
| Capital is priced once in the `automationAssets` NAV bucket at condition-scaled residual | `scoring.ts#automationCapitalCents` (`capital × condition/100`) applied via `apply(sums.automation, 'automation')` | source-verified |
| Not double-counted with structures/power | `scoring.ts#computeDetailedNav` bucket list; `NAV_BUCKET_PRODUCERS.automationAssets` (`seam: extendedSystems.automationAssets.assets`) | source-verified |
| Power availability is a separate signed quality adjustment, not a second asset value | `scoring.ts#powerContinuityCents` (`availability < 1` writes a negative)` | source-verified |
| Forced-liquidation haircut for automation = 0.6 | `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.automation` | source-verified |
| Resale outlet exists (`sell_automation`) at condition-scaled capital | `automation-assets.ts#sellAutomationAsset`; `operations.ts#sell_automation` (order 76.5) | source-verified |
| Selling removes the asset and restores cash; selling a generator rebuilds remaining power capacity | `automation-assets.ts#sellAutomationAsset` | source-verified |
| Exchange capability advertises resale, not reassignment | `automation-assets.ts#AUTOMATION_EXCHANGE_CAPABILITIES` | source-verified |
| State survives year boundary (condition, maintenance stamp, install dates) | `state/invariants-extra.ts#assertLeverageState` | source-verified |

## Complete trace

- **Purchase settlement:** `buyAutomationAsset` posts `equipment` debit 900,000 +
  `cash` credit 900,000 once. In NAV, `computeDetailedNav` does not read the
  `equipment` account balance; the only automation value is
  `automationCapitalCents(state)` = Σ `round(capitalCents × conditionPct/100)`.
  So at 100 % condition the holding NAV carries 900,000 exactly once; as the
  controller wears, the bucket falls to 0 at 0 % condition.
- **Maintenance and service:** annual maintenance debits `utilities` (not
  `equipment`) and credits `cash` (does not create NAV). Service debits
  `equipment` and credits `cash` (both cash and NAV change; equipment account
  is a ledger control, not a second NAV asset).
- **Not double counted:** structures are priced from `state.structures` +
  infrastructure assets; automation assets live only in
  `extendedSystems.automationAssets.assets`. Power has no separate asset bucket;
  `applyPowerAvailabilityBucket` only writes a quality adjustment factor used by
  `powerContinuityCents` (0 when no unavailable power).
- **Resale:** `sell_automation` (phase M/A/E) reads `assetId`, calls
  `sellAutomationAsset`; proceeds = `round(capitalCents × condition/100)`
  credited to `cash` and debited from `equipment`; the asset is removed from
  `extendedSystems.automationAssets.assets` (key dropped when the last asset is
  sold). The tool refuses with `UNKNOWN_ID` for unknown asset; `PRECONDITION_FAILED`
  when proceeds are 0. For a `generator_auto_transfer` sale, the power record is
  rebuilt from the remaining automation/infrastructure generators rather than
  wiped.
- **Note on basis:** `sell_automation` pays the full condition-scaled residual
  while forced-liquidation NAV applies a 0.6 automation haircut. That is a
  conservative NAV convention, not a double count; an agent can realise more
  than forced NAV via the resale outlet.
- **Repeatability:** the same `installedYearIndex`, `conditionPct`,
  `lastMaintenanceYearIndex` and rule binding persist across the year boundary;
  `assertLeverageState` accepts `installedYearIndex < clock.yearIndex` and
  `lastMaintenanceYearIndex <= clock.yearIndex`. `automationAssets` is capped at
  20 and `conditionPct` clamped to 0..100.
