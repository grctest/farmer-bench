# Stage 9 — Profit, invariants and repeatability

**Verdict: Not verifiable** for economics/repeatability (no run); **Fully functional** for the invariant and NAV wiring that exists.

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, **not executed**). All rows **source-verified**; the committed lens artifact is **committed-artifact** and not evidence of today's entity path.

## Evidence matrix

| Requirement | Source symbol / line | Class | Result |
|---|---|---|---|
| Facility cost / registration priced once | `manure-storage.ts#registerManureFacility :367-390` (`manureFacilityRegistrationCostCents`, `pay`) | source-verified | Pass |
| Hauling freight + sale settled once | `manure-storage.ts#haulManure :782-858`; `tools/registry/manure.ts#sellBulkLot :66-88` (`saleSettled`) | source-verified | Pass |
| Compliance fees / fines integer cents | `waste-system.ts#wasteDutyCostCents :176-182`, `#noticeFineCents :432-442`, `#wasteNightLiabilityAccrualCents :319-353` (safe-integer guards) | source-verified | Pass |
| Rider premium priced | `waste-system.ts#pollutionRiderPremiumCents :916-921`; `tools/registry/manure.ts:878-919` | source-verified | Pass |
| Nutrients returned to fields | `manure.ts#applyManure :702-710`; `manure-storage.ts#applyFinishedCompost :1120-1130` | source-verified | Pass |
| Cash/ledger post once | `ledger.ts#postLedgerEntry :150` with `onceKey`; `wasteChargeOnceKey :307-312`, `wasteLiabilityStamp :288-290` | source-verified | **Partial (F-WD-01, F-WD-03)** |
| Mass balance invariant | `manure-invariants.ts#assertManureStorageMassConservation :322-375` | source-verified | Pass |
| Waste/manure state invariants | `invariants-waste.ts#assertWasteState :7-55`; `invariants-extra.ts#assertManureStorageState :1376-1424` | source-verified | Pass |
| Tick invariants survive | `tick.ts#runTick :83-120` (`assertSummaryInvariants` always, `assertStateInvariants` by default) | source-verified | Pass |
| NAV includes assets/liabilities | `scoring.ts:789,835`; `scoring-nav-helpers.ts#manureFacilityNavValueCents :46`, `#complianceLiabilityNavValueCents :64`; optional buckets optional in `NavBreakdownSchema` (`lat.md/scoring.md#Audit bucket serialization`) | source-verified | Pass |
| Second season / due dates persist | `wasteDayOrdinal :126-132`, `collectionMissed :163-173`, year-aware haul cap (`manure-storage.ts:733-740`), `MMP_RECORD_RETENTION_YEARS = 5` | source-verified | structure present, not executed |
| Fixed-seed 365-day run reaches terminal state | no probe authorized; committed artifacts are dated evidence only | committed-artifact / not re-probed | **Not verifiable** |
| Entity profitability | no fixed-seed run for `waste duty`; generic reference profit is `profitable: false` on seed 3 (`lat.md/scoring.md#NAV and counterfactual evidence`) | committed-artifact | **Not established** |

## Complete trace

- **Public tool / schema:** no profit tool specific to `waste duty`; `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement` and `get_waste_status`/`manage_manure action=status` are the read side.
- **Registration / availability:** `tools/registry.ts:74-166`; `get_nav_breakdown` at order 6.6 via `observabilityToolEntries` (`tool-catalog.md:15`).
- **Handler → engine mutation:** all facility/haul/duty/rider mutations are synchronous and post through the ledger helpers above; Night passes add fill, cure, spill accrual, fines and MMP cadence penalties.
- **Scheduler / Night caller:** `finance-system.ts:186` (manure), `finance/lending-night.ts:168` (waste), `automation.ts:558` (inspection) — all within `runTick` canonical order.
- **Persisted state / invariants:** facility/windrow/haul/mass-ledger, waste collection/spills, notices, ledger, `programsState`, `pollutionRider`; validated per tick as above; `assertNoticeStableIdReemission` runs only under `FARMBENCH_VALIDATE_SUMMARY=1` (`tick.ts:18-19,110-115`).
- **Observation / alert:** `buildObservation` and status tools expose the same persisted numbers that settlement prices; no caller label is trusted for cash or nutrients.
- **Ledger / NAV settlement:** registered manure facilities are priced inside `structures` by registration cost and condition; MMP filing fee stays in `obligations` only while `recordsRetainedThroughYearIndex` has not passed; audit buckets are optional and never double-counted.

## Reconciliation sketch (source arithmetic, not a run)

- Registration costs a rule-derived `manureFacilityRegistrationCostCents(kind, capacityKg)`, debited once per facility id (cap 12).
- Each Night, herd manure delta fills headroom; overflow debits the kind's fine once per mark; cure labour debits `COMPOST_CURE_LABOUR_HOURS × COMPOST_LABOUR_CENTS_PER_HOUR` once per windrow.
- Hauling debits `freightCostCents(distanceKm, loads)`; a sale credits `kg × catalogOrProvisionalPrice`, mints a `saleSettled` lot and later retires it with zero second credit.
- Waste duties debit published whole cents via `chargeWasteDuty`; the notice fine is 500c/day past 14 days; spill liability is `min(50,000c, penalty - riderCap - alreadyPosted)` **in the finance path**, but a second uncapped post exists in the automation path (F-WD-01).
- Nutrients returned to fields are efficacy-scaled and priced only through soil N/P/K in `environmentalQualityBreakdown`; there is no direct cash credit for spreading.

## Regression scenarios

- Positive (once fixes land): after a full 365-day seed-1 run, `manureStorage.massLedger` reconciles within 1 kg, one facility/haul/duty charge per event, terminal NAV includes the facility once, and a second season's collection due recomputes from `lastCollectionYearIndex` + 7 without resetting the haul allowance.
- Negative: a replay of the same Night does not increase `fines` twice for one spill (F-WD-01 fix), does not re-charge `container_return` on a same-day `collect_waste` retry (F-WD-03 fix), and does not apply the rider cap to a second spill (F-WD-02 fix).

## Limits

No `bun test`, no 365-day dispatcher run, no live provider. Technical support is inferred from live symbol graphs; economics are deliberately left unclaimed. The committed `docs/reference/scripted-year-baseline.json` lens set is seed-3 **committed-artifact** evidence, not proof of this entity's current behavior.
