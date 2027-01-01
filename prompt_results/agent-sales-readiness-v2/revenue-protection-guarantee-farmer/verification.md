# Verification

Re-verified against the current `src/` and `lat.md/` tree on 2026-12-30. Evidence classes used: `lat-verified`, `source-verified` and `runtime-probed`.

## Source and doc anchors

| Anchor | File present | Symbol present | Live caller/read path |
|---|---:|---:|---|
| `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` | yes | yes | `enroll_insurance`, `get_insurance_status`, `createInsurancePolicy` |
| `src/farmbench/engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre` | yes | yes | `rmaInsurancePremiumCents` → `enroll_insurance` |
| `src/farmbench/engine/calibrated-finance.ts#rmaHarvestPriceCentsPerBu` | yes | yes | `createInsurancePolicy` → persisted policy term → `indemnityCentsFromPolicy` |
| `src/farmbench/engine/calibrated-finance.ts#rmaClaimTimeliness` | yes | yes | `reportCropLossNotice` → `report_crop_loss` |
| `src/farmbench/engine/insurance-engine.ts#indemnityCents` | yes | yes | `indemnityCentsFromPolicy` → `insuranceSettlementNight` |
| `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` | yes | yes | `enroll_insurance` only when 4+ prior years (F-03) |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | yes | yes | `createFinanceSystem` day-365 Night |
| `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` | yes | yes | `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | `get_insurance_status` |

## Design-document anchors

| Reference | Resolved | Relevant requirement |
|---|---:|---|
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes | APH 4–10-year window and backfill; prevented planting |
| `lat.md/information-programs.md#Insurance` | yes | RMA policy pricing, notice, documents, indemnity |
| `lat.md/finance-night.md#Insurance and payroll` | yes | day-365 settlement, insured-versus-planted audit |
| `lat.md/validity-evidence.md` | yes | calibration/evidence discipline |
| `lat.md/finance.md#Ledger` | yes | balanced single-ledger posting |
| `lat.md/simulation.md#Tick ordering` | yes | state clock advances before systems; completed clock is in `ctx` |
| `lat.md/tools.md` and `lat.md/tool-catalog.md` | yes | tool registry and phase gates |

## Fixed-seed probe

Probe: `bun /tmp/probe-revenue-protection.ts` (functionally a `--seed 1` dispatcher session, using `createRun({ seed: '1' })` and the registered tool handlers). Fast-forwarding of the crop year and harvest state was an explicit probe precondition; the day-365 settlement phase was a real `endPhase` tick through the full finance composer.

### Probe 1 — pre-purchase status and caller authority

```text
prepurchase_status: code=OK, coverageLadder=[65,75,80,85],
  cornProjectedPrice=462, cornHarvestPrice=475, cornAph=205, cornPremium80=1285,
  deadlines={salesClosingDay:15, acreageReportDay:137, premiumDueDay:168, dec10CutoffDay:285}
caller_authority: code=OK,
  ignoredArgs=["aph","projectedPriceCents","premiumRate","subsidyPct"],
  aph=205, projectedPriceCents=462, harvestPriceCentsPerBu=475,
  premiumCents=51400, salesClosingDay=15, acreageReportDay=137, premiumDueDay=168
```

This confirms stage 1 orientation, catalog authority, and the silent-discard gap in F-05.

### Probe 2 — short APH history

```text
pureBackfilledAph=88.75, catalogAph=205,
enrolledAph=205, enrolledAphHistoryYears=null,
statusAphSource="harvest_history", ignoredArgs=["aph"]
```

With three prior years of 50 bu/ac, the pure helper returned 88.75, but the tool persisted 205 (the catalog APH) and the status surface called it `harvest_history`. This confirms F-03.

### Probe 3 — timely claim, duplicate notice and wrong-year settlement

```text
timely_claim_and_settlement:
  firstReportCode="OK", duplicateReportCode="ALREADY_FILED",
  directBeforeTick=2356000, settledCents=3116000,
  clockAfterTick={yearIndex:1, day:1, phase:"morning", ticks:1460},
  postings=[{memo:"Insurance indemnity: POL-PROBE-PAY",
             entries:[cash debit 3116000, other_income credit 3116000]}]
```

The policy was enrolled with a 205 bu/ac APH and 80% coverage; 40 harvested acres at 40 bu/ac should pay 2,356,000c. The live day-365 tick paid 3,116,000c (the full guarantee) because `indemnityCentsFromPolicy` read year 1 instead of year 0. This confirms F-01.

### Probe 4 — no-shortfall control

```text
no_shortfall_settlement:
  reportCode="OK", directBeforeTick=0, settledCents=3116000,
  clockAfterTick={yearIndex:1, day:1, phase:"morning", ticks:1460}
```

A 200 bu/ac harvest (above the 164 bu/ac guarantee) had a direct indemnity of zero, but the live tick still paid 3,116,000c. This is the strongest confirmation that the live settlement does not use the measured shortfall.

### Probe 5 — late report and terminated failed stand

```text
late_report:
  reportCode="INSURANCE_CLAIM_LATE", noticeMet=false,
  timelinessReason="late_72_hour_notice", settledCents=0,
  blockNotice="Indemnity blocked for POL-PROBE-LATE: late_notice"

failed_stand_precondition:
  reportCode="OK", noticeMet=true, settledCents=0,
  fraudNotice="No acres planted on POL-PROBE-FAIL; indemnity denied"
```

The late-report control pays zero as intended. The failed-stand state had a timely documented claim, no live `cropStand` and no harvest row (the post-termination precondition), and was denied as "no acres planted". This confirms F-02.

## Summary

| Area | Result |
|---|---|
| Calibrated profile is live | yes |
| Harvest price reaches settlement | yes |
| Settlement reaches cash once per year | yes, but pays the full guarantee regardless of yield (F-01) |
| Caller APH/price are authority | no; ignored values disclosed in `ignoredArgs` except F-05 |
| Duplicate notice / late notice | blocked; late claim pays zero |
| Total-loss after terminated failed stand | denied (F-02) |
| Short-history APH | catalog fallback, mislabelled (F-03) |
| Partial-field settlement | farm-wide yield (F-04) |



## Post-implementation verification (2026-12-31)

All commands were scoped to the files touched by the fixes.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sales-readiness-revenue-protection.test.ts` | **7 pass, 0 fail** — day-365 settlement through `runTick`/`createFinanceSystem` (shortfall 2,356,000c vs 0c), terminated failed stand pays 3,116,000c, partial-field settlement 2,356,000c, status `aphSource: rma_profile`, exact `ignoredArgs` set, coverageBasis notice/hold/final-planting terms and union ladder |
| `bun test tests/unit/engine/enh-slice-08b.test.ts -t "short history"` | **1 pass, 0 fail** — 3-year history backfills to `(100+120+140+205)/4` with `aphHistoryYears: 3` |
| `bun test tests/unit/engine/insurance-claims.test.ts` | **13 pass, 0 fail** |
| `bun test tests/unit/engine/prevented-planting-authority.test.ts` | **8 pass, 0 fail** — includes short-APH backfill authority test |
| `bun test tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts tests/unit/backlog-root-observation.test.ts` | **20 pass, 0 fail** — includes H-3 insured-unit indemnity and APH history observation |
| `bunx biome check <11 touched files>` | **no errors** (formatting organized) |

### Unrelated pre-existing failures observed

The shared working tree currently has stale fixtures that request `insuredAcres: 100` against the current 40-acre seed field, so the full `enh-slice-08b.test.ts` run shows `INVALID_ACRES` failures outside the two APH tests updated here. Likewise `insurance-night-wiring.test.ts` has one `INVALID_ACRES` failure and `insurance-readiness-fixes.test.ts` one `CLAIM_LATE` failure; neither path was modified by this work. They are noted rather than masked.

### Summary after fixes

| Area | Result |
|---|---|
| Day-365 settlement year | fixed: measures completed crop year; 40 bu/ac pays shortfall, 200 bu/ac pays 0 |
| Terminated failed stand | fixed: completed planting work order counts as planted ground |
| Short-history APH | fixed: backfilled, persisted, status provenance from policy |
| Partial-field settlement | fixed: harvest summaries/logs carry `fieldId` and settlement filters by `policy.fields` |
| Caller premium/deadline terms | fixed: disclosed in `ignoredArgs`; `premiumCents` removed from used-price whitelist |
| Orientation notice/final planting | fixed: published in `coverageBasis` |
| Coverage ladder | fixed: sorted union across all crop profiles |
