# Stage 1 - Orientation

Question: does `buildObservation` show certification status, transition stage and available premium channels before sale?

## Evidence chain

- `src/farmbench/engine/observe.ts:2020-2043` declares `credentials.certifications` with `id`, `certificationId`, `status`, `recordCount`, `expectedRecords`, `recordsComplete`, `cropIds`, `feeCentsPerAcre`, `premiumPct` and `enablingTool`.
- The projection is `src/farmbench/engine/observe-views.ts:1187-1217`: it looks the definition up in the catalog, computes `recordsComplete` with `certifications.ts#certificationRecordsComplete`, resolves `status` with `certificationStatusFromState` (clock-derived, so a lapsed suspension is not shown stale) and names `log_certification_record` or `get_certifications` as the next tool.
- Channel availability before sale is visible in `src/farmbench/tools/registry/market-channels.ts:540-580` (crop acceptance and `CERTIFICATION_REQUIRED` data) and `src/farmbench/tools/registry/quotes.ts:325-340` (channel quote carries the required certification).
- Transition stage: `get_certifications` (`src/farmbench/tools/registry/certification.ts:406-470`) reports `daysRemaining`, `premiumPct`, `auditProbabilityPct`, `annualRecordRequirement` and `reachableThisRun` per program.

## What works

Status, record completeness, eligible crops, fee and headline premium are exposed in the main observation before any sale, with the enabling tool named.

## What is broken or missing

- **`premiumPct` is the definition's headline rate, not the rate a sale will pay.** `observe-views.ts:1211` reads `definition?.premium_pct`; the actual paid rate is prorated by `min(1, application.acres / saleUnits)` in `certifications.ts:269-274` (finding H1). An agent reading 9% can receive 0.36% on a 1,000-unit sale from 40 enrolled acres.
- **`expectedRecords` is one year's requirement.** `observe-views.ts:1196` uses `annual_record_requirement`, while `certifications.ts#certificationRecordsComplete` (`certifications.ts:533-564`) requires `annual` records for every year from `startedAt` through the current year. In a one-year run they agree; in a longer run the observation understates.
- Audit history (`lastAuditPassed`, `suspendedUntilDay`) is not in the observation; only `get_certifications` exposes it.

## Agent impact

The agent can see that it holds a certification, but cannot predict the premium it will actually be paid.

## Fix

Project the same prorated rate used at settlement: compute `certificationPremiumPct(..., { requireRecords: true, saleUnits })` for a representative sale unit, or publish the proration formula and the enrolled acres beside the headline rate. Align `expectedRecords` with `certificationExpectedRecords`.
