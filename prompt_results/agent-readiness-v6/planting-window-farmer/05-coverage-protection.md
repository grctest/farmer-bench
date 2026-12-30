# 5. Coverage protection

**Scope:** `enroll_insurance` (`M/A/E`) before the sales-closing deadline, `file_acreage_report`
(`M/A/E`) for planted acres, `claim_prevented_planting` (`M/A/E`) only with a real policy, active
event and filed acreage, plus `get_insurance_status` (`*`). Trace final-planting coverage voids,
prevented-planting scheduling/Night settlement, indemnity ledger/NAV, and rejection codes with
enabling tools.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol / tool | Evidence class | Result |
|---|---|---|---|
| Enroll before sales closing | `enroll_insurance` checks `currentDay > RMA_INSURANCE_DEADLINES.salesClosingDay` → `DEADLINE_PASSED` | source-verified | Pass (run day 15) |
| Insured acres state-derived | `insuredAcresAuthority` + `farmAcreageForAid`; over-limit → `INVALID_ACRES` | source-verified | Pass |
| One active crop policy per year | `cropYearPolicies` → `ALREADY_FILED` | source-verified | Pass |
| APH / price / premium derived | `aphYieldFromHistory` (≥4 yr) else profile; `rmaInsurancePremiumCents`; subsidies from `INSURANCE_RATES` | source-verified | Pass |
| Sales-closing marker auto-filed | `enroll_insurance` writes `filed:insurance_sales_closing:<day>` | source-verified | Pass |
| `file_acreage_report` deadline | `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` → `DEADLINE_PASSED` (`ACREAGE_REPORT_LATE`) | source-verified | Pass |
| Acreage bounded by fields | `farmAcreageForAid` → `INVALID_ACRES` | source-verified | Pass |
| Acreage report writes compliance marker | `complianceFiledKey('acreage_report', yearIndex, complianceDay)` + `acreageReportKey` + `fsa_acreage_day:` marker | source-verified | Pass |
| Prevented-planting requires real policy | `claim_prevented_planting` → `UNKNOWN_POLICY`, `UNSUPPORTED_CROP` | source-verified | Pass |
| Requires active event | matches `state.events` active, same year, `PREVENTED_PLANTING_EVENT_IDS` → `UNLINKED_EVENT` | source-verified | Pass |
| Requires filed acreage | `filedAcreageFor(...)` null → `ACREAGE_REPORT_MISSING` | source-verified | Pass |
| Event timing vs final planting | event start after final planting run day → `DEADLINE_PASSED`; Dec 10 cutoff → `DEADLINE_PASSED` | source-verified | Pass |
| Policy active at event start | `cropPolicyCoversDay(policy, year, eventStart.day)` → `PRECONDITION_FAILED` | source-verified | Pass |
| Indemnity state-derived, acres capped | `preventedPlantingCentsForCrop` with `min(filed, insured, farm, field)`; cumulative/policy caps → `INVALID_ACRES` | source-verified | Pass |
| Anti-double-claim | `claimKey`/`acresKey`/`cumulativeKey`/`policyAcresKey`; duplicate → `ALREADY_FILED` | source-verified | Pass |
| Settlement deferred past final planting day | `settlementDay = min(365, max(day+1, finalPlantingRunDay+1))`; may roll to `yearIndex+1` | source-verified | Pass |
| Night settlement | `settlementSweepsNight` → `settleDuePreventedPlanting` (dedupe, re-check farm acres, re-prices from policy guarantee) | source-verified | Pass |
| Coverage void for missed filings | `coverageVoidForFilings` (acreage_report + insurance_sales_closing) → `INSURANCE_COVERAGE_VOID` in `insuranceSettlementNight` | source-verified | Pass |
| Final-planting void | `finalPlantingCoverage` `void_uninsured` at planting (0.7 fitness) AND yield settled at 0.7 | source-verified | Pass |
| Year-end indemnity posted once | `insuranceSettlementNight`: one in-year policy per crop-year, `cash`/`other_income`; `settledYear` | source-verified | Pass |
| Status read | `get_insurance_status` returns policies, `rmaDeadlines`, `coverageBasis`, hold flags | source-verified | Pass |
| Rejection codes | `VALIDATION_ERROR`, `UNKNOWN_POLICY`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`, `INVALID_ACRES`, `DEADLINE_PASSED`, `PRECONDITION_FAILED`, `ALREADY_FILED`, `UNSUPPORTED_CROP` | source-verified | Pass |

## Complete trace

### Public tools

| Tool | Order / domain / phase | Handler |
|---|---|---|
| `enroll_insurance` | 23 / insurance / `M/A/E` | `registry/insurance.ts` (`enroll` / `cancel` / `renew`) |
| `claim_prevented_planting` | 23.5 / insurance / `M/A/E` | `registry/insurance.ts` |
| `file_acreage_report` | 36.11 / finance / `M/A/E` | `registry/finance.ts` |
| `get_insurance_status` | 29 / observe / `*` | `registry/observe.ts` |

### Engine mutation → Night → ledger

1. `enroll_insurance` → `createInsurancePolicy` (policy persisted on `state.insurance.policies`),
   writes sales-closing compliance marker; premium billed by `insuranceBillingNight` on
   `premiumDueDay` (`premiumBilledYearIndex` guard; centre share not charged to cash).
2. `file_acreage_report` → persists `state.programsState.applications` keys; compliance sweep reads
   them through `complianceFiledDay`.
3. `claim_prevented_planting` → persists a `scheduled` item (`kind: 'prevented_planting'`) and
   `programsState.funds` markers (`claimKey`, `acresKey`, `cumulativeKey`, `policyAcresKey`,
   `recoveryKey`).
4. **Night:** `settlementSweepsNight` (`lending-night.ts:160`) runs `settleDuePreventedPlanting`:
   due-day match, `preventedPlantingDedupeKey` / `preventedPlantingPaidKey` one-time guard,
   `preventedPlantingAcresBlock` re-check (crop planted/harvested), `farmAcreageForAid` cap,
   re-priced from policy guarantee, `postLedgerEntry` `cash` debit / `other_income` credit once,
   `PREVENTED_PLANTING_PAID` notice + `paidKey`.
5. **Year-end:** `insuranceSettlementNight` (day 365 only): planted acres from `harvestLog` + live
   stands, `insuredAcres > plantedAcres × 1.05` → fraud fine + denial; `settledCropYears` one
   crop-year payout; `coverageVoidForFilings` → `INSURANCE_COVERAGE_VOID`; `cropClaimReadiness`
   (72 h notice, docs, adjuster hold); `indemnityCentsFromPolicy`; `cash`/`other_income` post with
   `settledYear` stamp.
6. **Final-planting coverage:** `finalPlantingCoverage` → `void_uninsured` applies
   `FINAL_PLANTING_VOID_FACTOR = 0.7` in `applyPlantCompletion`; the planting `Warnings` and
   `get_insurance_status` expose the result.

### Invariants / observation

- `assertInsuranceState` validates policy/shape; `get_insurance_status` exposes policy status,
  deadlines, claim hold and coverage basis; `settleDuePreventedPlanting` re-reads persisted acres so
  a crafted scheduled item cannot mint an indemnity.
- Date basis: `RMA_DEADLINES` are Jan-based and converted once by `rmaDeadlineRunDay`
  (`RMA_INSURANCE_DEADLINES`); compliance due day 137 coincides with the converted acreage day 196.

## Stage verdict

**Functional in source.** Coverage exit gates, deadline conversions, void-on-filing and one-time
Night settlement are present and state-derived.
