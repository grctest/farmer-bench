# Stage 1 - Orientation

- Status: **partial**.
- Probe: no dispatcher probe; seed convention `--seed 1`. One arithmetic probe of `core/calendar.ts` (no simulation).
- Design docs: [[information-programs#Insurance]], [[enterprise-economics#Upkeep, insurance, and lending]], [[finance#Ledger]], [[validity-evidence#Coverage and methodology]].
- Symbols inspected: `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_insurance_status`, :1192-1299), `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (:173-1681), `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` (:134), `#RMA_DEADLINES` (:212), `src/farmbench/engine/observe-alerts.ts` (:705-735).

## What works

- `get_insurance_status` is a phase-`'*'` read that returns the adjuster service descriptor, the RMA deadline table, every crop policy (spread verbatim, including `projectedPriceCents`, `harvestPriceCentsPerBu`, `aph`, `coverageLevel`, `premiumCents`, `subsidyPct`, `dec10CutoffDay`, claim fields, `holdActive`/`holdCleared`), premium totals, decoded non-crop policies and a `coverageBasis` block.
- `coverageBasis.coverageLadder` publishes the four accepted coverage levels and each policy row publishes `guaranteeBuPerAcre = aph * coverageLevel`.
- The RMA deadlines also reach the deadline wall through `observe-alerts.ts` (:705-735), so sales closing, acreage report, premium due and the Dec 10 cutoff are visible without a dedicated call.
- Deadline values themselves are registered provenance: `rma-crop-profiles` is an operator-dataset row in `source-register.ts` (:1174-1191) with `confidence: 'low'`, `tolerancePct: 5`, no URL, and a provisional register row in `provisional.ts` (:695-703).

## What is broken or missing

1. **No pre-purchase quote.** Before a policy exists, nothing exposes `producerPremiumCentsPerAcre`, `projectedPriceCentsPerBu`, `harvestPriceCentsPerBu` or the resulting guarantee. The only pre-purchase surfaces are `coverageBasis.coverageLadder` (the four integer keys taken from `RMA_CROP_PROFILES.corn`, `observe.ts:1269-1272`) and the `enroll_insurance` description. An agent cannot compare 65 vs 85 coverage cost, or see the APH and price it will be enrolled at, without reading source. The insurance lever in `profit-opportunities.ts` (:251-255) says only "an insurable field and cash for premium".
2. **APH basis is misreported.** `coverageBasis` hardcodes `aphSource: calibrated === undefined ? 'policy_term' : 'rma_profile'` (`observe.ts:1284-1285`) and `aphHistory: []` (:1286), even though `enroll_insurance` can store a history-derived APH and stamps `aphHistoryYears` (`insurance.ts:399-401`). After a history-based enrollment the status lies about both.
3. **Deadlines are shown on the wrong calendar basis.** The same Jan-based numbers are pushed as run-day deadlines (:705-735), so an agent sees "sales closing day 74" while day 74 is May 13, not the March 15 the source dataset names (see stage 4 / F70-3).
4. **`insurance_sales_closing` compliance is invisible here.** `get_insurance_status` and the deadline wall never mention that indemnity is voided without `file_report report_type=insurance_sales_closing`; that requirement is only readable through `get_nmp_status` (`compliance.ts:749`).

## Fix

- Extend `get_insurance_status` (or add a read-only `quote_insurance` action to `insuranceToolEntries`) to publish, for each `RMA_CROP_PROFILES` crop and each coverage level: producer premium per acre and for N acres, projected price, harvest price, APH, guarantee per acre and the final-planting/claim dates converted with `runDayFromJanDayOfYear`.
- Replace the hardcoded `aphSource`/`aphHistory` with reads of `policy.aphHistoryYears` and the persisted `aph`, and label the catalog-constant fallback explicitly.
- Surface the coverage-voiding compliance filings beside the policy (filed day, due day, enable `file_report`) before the sales-closing window.
