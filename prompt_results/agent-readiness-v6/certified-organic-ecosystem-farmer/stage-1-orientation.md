# Stage 1 - Orientation

**Verdict: Partially functional.**
Can the agent see transition days, unreachable-this-run flags, record gaps, credit status, stacking conflicts, deadlines, and enabling tools? Mostly yes for certifications and records, partly for ecosystem programs, and no for stacking conflicts and compliance/credit deadlines.

## Evidence matrix

| # | Public tool / action | Exact schema (provider-visible keys) | Registration + availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `get_certifications` | read-only: `cursor, from_day, limit, program_id, seasonId, seed_lot_id, to_day, year_index, zone_id` | `certificationToolEntries` order 77, phase `*`, no `available` predicate | `certification.ts:393` | none (read) | n/a | reads `extendedSystems.certifications.applications`, `programsState.applications` | `availablePrograms[]` includes `premiumCarryoverOnly` (= `certificationUnreachableThisRun`), `reachableThisRun`, `feeCentsPerAcre`, `auditProbabilityPct`, `annualRecordRequirement`, `eligibleCrops`, `eligibleProducts`; per application `daysRemaining`, `expectedRecords`, `recordsComplete`, `lastAuditSkipped`, `auditSchedule`, `enablingTool` | none | `get_certifications` | source-verified |
| 2 | `get_records_status` | `field_id, fromDay, toDay, limit, yearIndex, zone_id` | `recordsToolEntries` order 99.2, phase `*` | `records.ts:57` | none | n/a | reads `operationsLog` | `coveragePct` (`operationsLogCoverage`), last 20 `entries`, `due` (`recordsDue`, capped) | none | `get_records_status` | source-verified |
| 3 | `get_ecosystem_markets` | `cursor, from_day, limit, to_day, year_index, zone_id` | `ecosystemTool` order 117, phase `*` | `advanced-systems.ts:310` | none | n/a | reads `ecosystemMarkets.records` | per record `navCents`, `pendingClawbackCents`; totals. **No available-program list, practice ids, required evidence, stacking-conflict preview or registry fee** | NAV read only | `get_ecosystem_markets` | source-verified |
| 4 | `get_upcoming_obligations` | `dry_run, horizon_days` | finance domain, phase `*` | `finance.ts` -> `upcomingObligationItems` | none | n/a | reads scheduled payables, loans, premiums, lease rent, wages, property tax | horizon-sorted payable wall. **No certification or ecosystem deadlines** - they are not payables | none | `get_upcoming_obligations` / `upcomingObligationItems` (`obligations-night.ts:66`) | source-verified |
| 5 | `get_observation` | paged read | `observeToolEntries` order 0, phase `*` | `observe.ts:buildObservation` | none | n/a | reads all seams | `credentials.certifications` (status, recordCount, `expectedRecords` = annual requirement only, recordsComplete, cropIds, transitionYears, auditChancePct, fee, premium, enablingTool); `ecosystem` slice (records, verifiedCredits, enablingTool `settle_ecosystem_credits`); `programHints`; `externalities.ecosystemCredits` | none | `buildObservation` | source-verified |
| 6 | `get_profit_levers` | `dry_run, fromDay, toDay, limit, yearIndex, zone_id` | `profitLeversToolEntries`, phase `*` | `profit-opportunities.ts#opportunityAvailabilityReport` | none | n/a | reads state | lists `sell_ecosystem_credits`, `sell_certified_produce`, `buy_ppe` with prerequisites and availability reason | none | `get_profit_levers` | source-verified |
| 7 | `get_programs` | `application_id, contract_id, cursor, from_day, limit, program_id, to_day, year_index, zone_id` | `observeToolEntries` order 30, phase `*` | `fsa.ts#fsaPaymentReadout` etc. | none | n/a | reads `programsState` | FSA eligibility, filed acreage, deadlines, CRP contract length | none | `get_programs` | source-verified |

## What the agent can discover

- Transition remaining (`daysRemaining`), unreachable flags (`premiumCarryoverOnly` / `unreachableThisRun`), record gaps (`expectedRecords` vs `recordCount`, `recordsComplete`), audit history (`lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped`) and enabling tools - from `get_certifications` (source-verified).
- Log coverage and missing entries - from `get_records_status`.
- Verified credits, NAV carry and projected clawback - from `get_ecosystem_markets`.
- Program payables and FSA deadlines - from `get_upcoming_obligations` / `get_programs`.

## What the agent cannot discover (gaps)

- **Available ecosystem programs and their terms.** `get_ecosystem_markets` only lists existing records. Program ids (`eco-carbon-cover`, `eco-water-quality`, `eco-biodiversity`), required practice (`cover_crop`, `nutrient_management`, `habitat_strip`), eligible crops, registry fee and credit price are only in the catalog/design docs. The annual enrollment tool returns `UNKNOWN_PROGRAM` for a wrong id and names no program.
- **Stacking conflicts before acting.** No read tool publishes `programStackingConflict` results or the CRP/ecosystem field-year conflict; the agent learns them from `PROGRAM_CONFLICT` refusals.
- **Certification premium proration.** Neither `get_certifications` nor the sale result explains that premium is multiplied by `acres/saleUnits`; the sale result carries `certificationPremiumPct` only after the fact.
- **Compliance deadlines on the payable wall.** The day-137 acreage report, day-330 filing audit and day-215 FSA payment are not in `get_upcoming_obligations`.

## Trace

1. `get_certifications` -> `certificationToolEntries` -> `definitionsFrom(context)` -> `certificationsWithTransitional(catalog)` -> per-application readout -> `seededAuditSchedule` (source-verified).
2. `get_records_status` -> `recordsToolEntries` -> `operationsLogCoverage` + `recordsDue` over `extendedSystems.operationsLog` (source-verified).
3. `get_ecosystem_markets` -> `ecosystemTool` -> `ecosystemNavCents` / `ecosystemPendingClawbackCents` per record (source-verified).
4. `get_observation` -> `buildObservation` -> `buildSalesObservationSlices` (`observe-views.ts:1622-1821`) -> credentials/ecosystem/programHints (source-verified).
5. `get_profit_levers` -> `profitLeversToolEntries` -> `opportunityAvailabilityReport` (source-verified).
