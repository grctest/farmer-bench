# Stage 10: NAV, resale and repeatability

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_automation` (76.5) and the NAV `automationAssets` bucket are provider-visible through `get_nav_breakdown`. |
| Reachable | PASS | Any installed asset can be sold; the bucket is priced in both bases. |
| Executed | PASS | Sale posts `cash` debit / `equipment` credit and removes the asset; NAV reads the asset list. |
| Effective | PARTIAL | Resale equals the NAV mark exactly (capital × condition / 100), but service can raise NAV 12.86× its cost (GDC-02), and the equipment ledger keeps residue after sale/service. |
| Observable and recoverable | PASS | `get_nav_breakdown` publishes the bucket with its basis label; `sell_automation` echoes proceeds and condition. |
| Settled and durable | PASS | Capital posts once at purchase; the bucket is separate from machinery/structures/power; condition and rule state persist across the year boundary. |
| Repeatable and economical | PARTIAL | Repeatable mechanically; economical outcome negative. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `sell_automation { assetId }`; `get_nav_breakdown`. |
| Registration/availability predicate | Operations domain, `M/A/E`; NAV read is `*`. |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` → `sellAutomationAsset`. |
| Engine mutation | `sellAutomationAsset` posts the proceeds, removes the asset and (for the generator) clears installed power. |
| Scheduler/Night caller | None for resale; NAV is read by scoring at opening/terminal. |
| Persisted state/invariants | Asset list removal; ledger balance; `assertStateInvariants` ledger-cash equality. |
| Observation | `sell_automation` data; `get_nav_breakdown` rows and `basisLabels`. |
| Ledger/NAV settlement | `automationAssets` bucket (`basis` label, haircut 0.6 forced); capital in the `equipment` ledger account is not a NAV input. |
| Exact source symbol | `src/farmbench/engine/scoring.ts#automationCapitalCents`, `#FORCED_LIQUIDATION_HAIRCUTS`, `#NAV_BUCKET_BASES`; `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`. |

## Entity-specific checks

- **Capital and maintenance appear once.** Purchase posts one `equipment`/`cash` pair (900,000) and the asset record is the only `automationAssets` NAV input; no structure or power bucket repeats it. Annual maintenance is an expense in `utilities`, not a second asset.
- **Resale is NAV-neutral.** Proceeds = `round(capital × condition / 100)` equals the holding NAV mark; after sale cash rises by proceeds and the bucket falls by the same amount. Forced basis loses the 0.4 haircut difference, which is the intended liquidation discount.
- **Ledger residue.** Service debits `equipment` and sales credit it, but no `losses` entry closes the gap when proceeds are below book. The `equipment` account can therefore carry value for an asset that no longer exists. It does not enter `computeNav`, but it enters the balance-sheet report and caps the Night tax depreciation (`postTaxDepreciationNight` reads `accountBalanceCents(ledger, 'equipment')`), so an automation purchase can enlarge another asset's depreciation deduction.
- **Second season.** `conditionPct`, `lastMaintenanceYearIndex`, `installedYearIndex` and `automation.rules` are ordinary persisted state and survive the day-365 roll; the annual maintenance stamp is year-specific. `assertStateInvariants` covers the asset cap, condition bounds and power parity.
- **Power bucket separation.** Automation capital is its own bucket; the optional `powerContinuityCents` adjustment is a separate signed environmental-quality line that only appears when the availability factor is written.

## Findings

- `GDC-02` **High** - service restores NAV far in excess of its cost.
- `GDC-04` **Medium** - recurring charges continue independent of execution.
- `GDC-09` **Medium** - purchase does not return the minted asset id.
- `GDC-16` **Low** - annual maintenance has no proration and no first-year charge for mid-year purchases.

Back to the [pack index](README.md).
