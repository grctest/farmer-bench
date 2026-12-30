# Stage 10 — NAV, resale and repeatability

**Stage result: Functional (source-verified).** The controller’s capital is valued once in its own `automation` NAV bucket (condition-scaled, 0.6 forced-liquidation haircut), is separate from `machinery` and `structures`, and its purchase/sale post once through the ledger. A second season keeps the asset, condition, maintenance stamp and rule binding because none of those fields are reset at the year boundary.

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| Asset residual capital: `capitalCents * conditionPct / 100` | source-verified | `scoring.ts:376-386` (`automationCapitalCents`) | Pass |
| `automation` NAV bucket is separate and summed once | source-verified | `scoring.ts:915,1010,1070,1093` | Pass |
| Forced-liquidation haircut 0.6 applies to the automation bucket | source-verified | `scoring.ts:1177` (`automation: 0.6`) | Pass |
| No double count with machinery/structures/power buckets | source-verified | `automation` bucket only reads `extendedSystems.automationAssets.assets`; power continuity is a quality overlay, not asset value (`scoring.ts:704-715`) | Pass |
| Purchase posts capital once: equipment debit / cash credit | source-verified | `automation-assets.ts:219-239` | Pass |
| Sale credits `cash` and removes the asset once; proceeds = `capital * condition / 100` | source-verified | `automation-assets.ts:602-698` | Pass |
| Sale is a real outlet, registered, provider-visible | source-verified | `operations.ts:831-880` (`sell_automation`, explicit schema with `assetId`) | Pass (A-F3 resolved) |
| Sale refuses an already-sold/unknown id | source-verified | `automation-assets.ts:607-608`; `operations.ts:866-876` | Pass |
| A 0% asset cannot be sold | source-verified | `automation-assets.ts:609-612` | Low — IC-12 |
| Sale does not mint cash | source-verified | exact reverse ledger pair; no subsidy/price arg | Pass |
| No automation-asset reassignment offered | source-verified | `AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetReassignment: false` (`automation-assets.ts:834-840`) | Pass |
| State survives year boundary / second season | source-verified | asset/rule fields are persisted in `extendedSystems`/`automation`; no year reset in `automation.ts`; maintenance stamp `lastMaintenanceYearIndex` allows a new yearly charge (`automation-assets.ts:471-547`); invariants allow prior installed year | Pass (source-verified, not probed) |

## Trace

- **NAV:** `buildNav` sums raw buckets. `automation = automationCapitalCents(state)` (line 915), applies the `automation` haircut 0.6 in forced-liquidation basis (line 1177) and includes it once in total (lines 1070, 1093). `get_nav_breakdown` exposes `automationAssets` (`tools/registry/observability.ts:1552`).
- **Ledger:** purchase (`buyAutomationAsset`) debits `equipment` and credits `cash` for 1,200,000¢ and recomputes `finance.cashCents` from the ledger. Service debits `equipment` (restoration) and credits `cash`. Annual maintenance debits `utilities` and credits `cash`. Labour upkeep debits `labor` and credits `cash`. Sale debits `cash` and credits `equipment` for the condition-scaled proceeds.
- **Resale:** `sell_automation { assetId }` calls `sellAutomationAsset`. Proceeds are engine-derived (`round(capitalCents * condition / 100)`), never caller-supplied. For a generator sale, only that asset's kW/fuel contribution is removed and remaining generators are re-summed.
- **Repeatability:** the asset stays in `extendedSystems.automationAssets` across the clock's `yearIndex` increment; `lastMaintenanceYearIndex` stamps the new year so the annual 90,000¢ charge fires once; the rule list persists; `conditionPct` persists. `assertStateInvariants` validates the asset row (`installedYearIndex <= clock.yearIndex`, condition 0–100) and `assertAutomation` validates the rule (`invariants-advanced-systems.ts:161-196`).

## Findings

- **IC-12 (Low):** a worn-out (0%) asset is stranded (sale refused) until serviced; consider zero-proceeds disposal.
- **IC-09 (Medium):** NAV carries the asset at `capital × condition`; the economic upkeep (maintenance + labour) is charged to cash but the 0.5 h/day saved is not a cash credit (see stage 12).
- No double counting or money-minting path was found in the source.

## Regression scenarios

- **Positive:** after a day-1 purchase, `get_nav_breakdown.automationAssets` is 1,200,000 (book) and 720,000 (forced); after 10 executed Nights and a `service_automation` (9,000¢), book value returns to 1,200,000 and cash changed by −1,200,000 − 9,000.
- **Negative:** selling the same asset twice fails on the second call (`UNKNOWN_ID`) with no ledger change; selling a 0% asset is refused (`PRECONDITION_FAILED`) and leaves it in state.
