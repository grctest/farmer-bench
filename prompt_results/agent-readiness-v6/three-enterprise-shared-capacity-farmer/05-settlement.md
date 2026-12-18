# Stage 5 - Settlement

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

## What the agent must be able to do

Each enterprise's output mints and settles once, shared costs are allocated once, and NAV holds
all three asset buckets with no double count. Source shows settlement is guarded by
**per-transaction once-keys** (lot id, contract offer + year, enrollment id, lease id + year/day)
and NAV counts each asset family once; but there is **no per-enterprise cash/revenue account or
NAV bucket** - dairy rolls into `livestock`, flowers into `growingCrops`/`inventory`/`structures`,
greenhouse into `structures`/`growingCrops`, apiary into `apiary`. The land-enterprise double
count is confirmed removed (resolved item).

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mint/settle dairy output | `collect_products`, `sell_product` (livestock-only tool, hidden without `livestock` domain) | `sell_product` in `LIVESTOCK_ONLY_TOOLS` (registry.ts:1041-1051); `buy_livestock` prerequisite `livestock` | livestock handlers; value write-down via `removeHeadAndValue` | product lot / cash once per collection or sale | Night dairy pass + finance sweep | `state.livestock`, inventory lot; proportional head/value invariant `valueRemoved + remaining == startingValue` | dairy/herd status | `cash`/`other_income`, inventory | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath`:68-121 | source-verified |
| Mint/settle apiary output | `manage_bees action:harvest`, `sell_product`/honey sale, `manage_bee_contract` | apiary/bees tools advertised from opening (no `prerequisite:'apiary'`), fail `UNKNOWN_ID` until colonies exist | apiary handlers; `pollinationSettlementOnceKey` | pollination payment once per `offerKey:yearIndex`; deposit/refund own keys | Night apiary system | `apiary:pollination-settlement:${offerKey}:${yearIndex}`; `pollinationDepositPostedCents` reads back posted `cash` debit | `get_apiary_quality`, `get_bee_treatment_guard` | `cash`/`other_income`, `apiary` NAV bucket | `src/farmbench/engine/bees.ts`:1910-1917; `src/farmbench/engine/apiary-booking-fee.ts#pollinationSettlementOnceKey`:74-88 | source-verified |
| Mint/settle greenhouse/flower output | `manage_greenhouse`, `sell_direct` and own sale tools | greenhouse phase `M/A/E`; sale tools registered once each | `advanceFlowerEnterpriseNight` explicitly settles/prices **no** sale (978); sale in tool handlers | notices keyed `NOTICE-FLOWER-EXPIRY-${lot.id}`; sale idempotent by lot/once-key | `runNightDomainPasses`:534 flower, 544 greenhouse | flower lot seams, greenhouse field seam | `transplantAlerts`, `greenhouseAlerts` | `cash`/inventory; value in `growingCrops`/`inventory`/`structures` | `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`:978-1008 | source-verified |
| Shared cost once | no public action (Night) | system-driven | `postOnceKeyedLedgerEntry`, `hasLedgerOnceKey` | posts once per once-key | finance/Night sweeps (`lending-night.ts#settlementSweepsNight`:106-145) | once-key journal prevents retry double post | `get_ledger` | farm-level accounts only, **no enterprise dimension** (TESC-01) | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`:283-320; `src/farmbench/engine/lending-night.ts#settlementSweepsNight`:106-145 | source-verified |
| Compute NAV | `get_nav_breakdown` (read-only) | one observe entry | `computeNav` → `navCore` → `assembleNav` | none (valuation) | scoring system each tick | `NavBreakdown` asset-family buckets: cash, inventory, machinery, structures, livestock, apiary, weanedHeadPremium, growingCrops, perennialStands, land, receivables, prepaidExpenses, coopEquity, automationAssets, sensors, waterRights, margin, ecosystemCredits, environmentalQuality, certificationNavCents - minus debt + obligations | breakdown with basis labels (`NAV_BUCKET_BASES`, `navBasisLabels`) | no dairy/greenhouse/flowers bucket; dairy⊂livestock, flowers⊂growingCrops/inventory/structures, greenhouse⊂structures/growingCrops | `src/farmbench/engine/scoring.ts#computeNav`:1032-1038 / `#assembleNav`:949-971 / `#navAssetTotalCents`:1379-1402 | source-verified |
| Land-enterprise double count | `enroll_land_enterprise` | one entry | `enrollLandEnterprise` posts payment once (`land-payment:${id}`) | `landEnterpriseReceivable` computed at scoring.ts:947 but excluded from `total` and asset totals; `leaseRentLiability` excluded from liability totals | finance Night + scoring | fields at 100-103 and comment 1004-1007 document exclusion | audit bucket serialization | no double count | `src/farmbench/engine/scoring.ts#assembleNav`:947-971; `src/farmbench/engine/land-enterprises.ts`:258-275 | source-verified (resolved) |
| Reconcile / invariants | `get_nav_breakdown` reconciliation rows | read-only | `reconcileNavBreakdown` / `assertNavBreakdownReconciles` | none | scoring system | `total === assets − liabilities`; alias pair `ecosystemCredits`/`ecosystemCreditsNavCents` must agree | basis labels on every row | - | `src/farmbench/engine/scoring.ts#reconcileNavBreakdown`:1424-1447 / `#assertNavBreakdownReconciles`:1450-1460 | source-verified |
| Terminal settlement | no public action | forced-basis only | `terminalSettlementPosting` calls `terminalSettlementPayout` | balanced ledger entries + cash on forced basis; holding posts nothing | `src/farmbench/season/attempt.ts#terminalSettlementPosting` | `AttemptSettlementManifest` | score cards | no per-enterprise payout split | `lat.md/scoring.md#Optional NAV buckets and settlement posting`:25-29 (**committed-artifact**); `src/farmbench/season/attempt.ts#terminalSettlementPosting` | committed-artifact + source-verified |

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | One entry per sale/settlement tool; `get_nav_breakdown` is the single NAV read. |
| Reachable | Pass (source) | Livestock/value-added gating is state-derived (`LIVESTOCK_ONLY_TOOLS`, value-added inventory check at registry.ts:1058-1061); no caller-forged price reaches cash (`market-sale-paths.ts#settledLotPriceCents` is authoritative). |
| Executed | Not verified | No probe; Night finance/scoring systems are live in source. |
| Effective | Pass (source) | Outputs settle through once-keyed ledger postings; NAV prices persisted state; land-enterprise double count removed. |
| Observable / recoverable | Pass (source) | `get_nav_breakdown`, trial balance, `get_ledger`, basis labels; rejection codes specific and non-destructive. |
| Settled / durable | Pass (source) | Once-keys + `assertStateInvariants` + `assertNoCatalogReferences` on each commit (`dispatcher.ts:1620-1625`); scores survive phase/year boundaries. |
| Repeatable | Pass (source) | Replaying settlement hits the same once-key journal and is a no-op. |
| Economical | Not established | No fixed-seed 365-day run; reference-year artifact unprofitable on all seeds (**committed-artifact** via `lat.md/scoring.md#NAV and counterfactual evidence`). |

## Notes

- "Each enterprise's output mints and settles once" is true **per transaction**, not per
  enterprise: there is no enterprise-level P&L ledger. This is the accounting side of TESC-03.
- "Shared costs allocated once" is true **once at farm level**, not allocated across the three
  enterprises (TESC-01).
- "NAV holds all three asset buckets" is **not literal**: NAV buckets are asset families, so
  dairy/greenhouse/flowers have no distinct bucket and cannot be reported separately. Value is
  not lost or double counted, but it is not attributable (TESC-03).
- No Critical/High finding in this stage.
