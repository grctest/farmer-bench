# Stage 10: NAV, resale and repeatability

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_automation` (order 76.5, M/A/E) is registered with a closed schema (`action`, `assetId`). |
| Reachable | PASS | Always admitted in M/A/E; `assetId` must exist and have positive condition-scaled proceeds. |
| Executed | PASS | `operations.ts#operationsToolEntries (sell_automation)` -> `sellAutomationAsset`. |
| Effective | PARTIAL | The asset is removed and cash is credited, but the equipment ledger keeps the remaining book basis and no disposal loss is posted (F-VC-07). |
| Observable and recoverable | PASS | Proceeds are condition-scaled and published in the result; a zero-proceed asset is refused with `PRECONDITION_FAILED`. |
| Settled and durable | PASS | NAV counts automation once in its own bucket; the sale's cash posting is balanced. |
| Repeatable and economical | PARTIAL | State persists across the year boundary by construction, but no second season was run (no runtime claim). Resale exists; reassignment does not (`AUTOMATION_EXCHANGE_CAPABILITIES`). |

## Trace

| Link | Exact source |
|---|---|
| NAV bucket | `scoring.ts#automationCapitalCents` (lines 349-359): `round(profile.capitalCents * condition / 100)`; summed into `RawNavSums.automation` and `NavBreakdown.automationAssets` (lines 816, 904, 963, 986) |
| NAV basis | `NAV_BUCKET_BASES.automationAssets = 'basis'`; forced haircut `automation: 0.6` (`FORCED_LIQUIDATION_HAIRCUTS`, line 1066) versus machinery 0.75, structures 0.5 |
| NAV reconciliation | `navAssetTotalCents` includes `automationAssets` once (line 1394); it is not part of `structures` or `machinery`; the power-continuity bucket is a separate signed write-down, not a second asset value |
| Terminal settlement | `terminalSettlementPayout` groups automation with machinery/sensors in the equipment recovery tier (lines 1724-1727) |
| Purchase posting | `buyAutomationAsset`: `equipment` debit / `cash` credit, 1,800,000c |
| Resale handler | `operations.ts#operationsToolEntries (sell_automation)` (lines 766-816) |
| Resale engine | `automation-assets.ts#sellAutomationAsset` (lines 552-619): `proceeds = round(capital * condition / 100)`, refuses `<= 0`, posts `cash` debit / `equipment` credit for proceeds only, removes the asset, and clears generator capacity/fuel/switch when selling `generator_auto_transfer` |
| Exchange capabilities | `automation-assets.ts#AUTOMATION_EXCHANGE_CAPABILITIES = { automationAssetResale: true, automationAssetReassignment: false, sensorResale: false, sensorReassignment: false }` |
| Persistence across years | `clock.ts#advancePhase` rolls day 365 into `yearIndex + 1, day 1`; no automation reset exists on the year boundary (the only `day === 1` automation code is the maintenance stamp) |
| Persisted state | `extendedSystems.automationAssets`, `lastMaintenanceYearIndex`, `ledger`, `finance.cashCents`, `automation.rules` |
| Invariant | `assertLeverageState`; `assertAutomation` |
| Evidence class | source-verified |

## Entity-specific checks

- **Counted once.** The asset's residual appears in exactly one NAV bucket (`automationAssets`). It is not in `machinery` (machines list), `structures` (structures + registered infrastructure + manure facilities) or the power-continuity bucket (a derived write-down of the same capital, not an addition). The purchase's `equipment` ledger balance is not itself a NAV input, so there is no ledger-plus-asset double count.
- **Maintenance in NAV and cash.** Annual maintenance debits `utilities` (expense) and credits `cash`; it does not change the asset bucket. Service debits `equipment` and credits cash; it does not change the asset bucket either (condition does).
- **Resale residual.** Proceeds equal the same condition-scaled number NAV carries, so a sale is NAV-neutral on the day: asset bucket -X, cash +X. The ledger, however, is credited only X against a purchase debit of 1,800,000c; the leftover basis stays in `equipment` and no `equipment_disposal_loss` is booked. The balance sheet therefore shows equipment that no longer exists, and the income statement never recognizes the disposal loss (the machinery path does both: `registry/machinery.ts#sell_machine` credits book value and posts a gain or loss).
- **Second season.** Persisted condition, service-due state and rule bindings are ordinary state fields, and nothing resets them at the year roll, so a 730-day run would carry them. This is source reasoning; it is **not** runtime-probed, and the second-season economics are unverified.

## Findings

- F-VC-07 (Medium): resale books no disposal loss / leaves a phantom equipment balance.

Back to the [pack index](README.md).
