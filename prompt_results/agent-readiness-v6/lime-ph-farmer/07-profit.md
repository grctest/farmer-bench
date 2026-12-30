# 07 — Profit

Measure corrected-pH sufficiency/yield against spend across a season and a
second cycle. Technical support and economic viability are reported separately.

## Public surface traced

| Item | Exact value |
|---|---|
| Tools | `soil_test`, `recommend_lime`, `apply_lime`, `variable_rate_apply`, `order_input`, `buy_machine`, `configure_machine`, `get_field_budget`, `get_nutrient_status`, `get_field_status`, `get_soil_report` |
| Engine paths | `soil.ts#applyLime` → `phQualityFactor` → `agronomy.ts` daily quality → `yield.ts#biologicalYield` → `crop-completion-harvest.ts` (`soilGradingQualityFactor`, `limeStalenessYieldFactor`); `scoring.ts#computeNav` |
| Persisted state | `field.soil.ph`, `field.zoneSoils`, `field.lime`, `field.soilTests`, `inventory` (`lime`, t), `ledger`, `workOrders` |
| Ledger / NAV | cost postings as `06-cost-control.md`; NAV includes `cash`, `inventory`, `machinery`, `growingCrops` |
| Evidence | `source-verified` (no runtime probe) |

## Source-derived economics for the opening state

All figures `source-verified` from `src/farmbench/engine/scenario.ts`,
`soil.ts`, `soil-grading.ts`, `crop-completion.ts` and the catalogs:

- Opening soil: loam, pH **6.5** (`startingSoil`). `PH_OPTIMAL_BAND` is 6–7, so
  `phQualityFactor(6.5) = 1.0` already. There is **zero** sufficiency headroom
  to recover at day 1.
- A pH below 6.0 is needed for `phQualityFactor` to fall below 1.0. The only
  source-driven pH drop is synthetic-N acidification
  (`soil.ts#acidificationPhDelta`), capped at `0.5` pH per application and
  priced at `0.0015 × lb N/ac`. From 6.5 to <6.0 requires an application above
  ~333 lb N/ac — far above the published corn MRTN band — so a one-season drop
  below the optimal band is not a normal path in the default opening.
- Lime is therefore a pure cost in the default opening state: 3,500 c/t +
  a 2,400,000 c spreader + 60,000 c `lime_spreader_kit` (+ 7-day lead time).
  `createLimeWorkOrder` even emits the warning `field pH 6.5 is already in the
  6-7 sufficiency band; extra lime is unlikely to pay`.
- The soil-class ceiling (class B = 0.85) is separate and cannot be lifted by
  liming (`soilClassYieldMultiplier`), so liming cannot raise the `F-001`
  yield ceiling either.
- `applyLime` blocks at pH ≥ 7 (`LIME_AGRONOMIC_WINDOW_CLOSED`); 6.5 is below
  it, so the tool would accept a pointless application.

## Staleness horizon (technical, not economic)

- `LIME_STALE_SEASONS = 3` → `LIME_STALE_DAYS = 1,095`; the default window is
  `LIME_STALE_DAYS_WITHIN_HORIZON = round(365 × 0.75) = 274` days. A day-1
  application therefore matures within a 365-day run.
- `PAYBACK_BEYOND_HORIZON` and the three-season branch only trigger when a
  caller passes `staleAfterDays: LIME_STALE_DAYS`. **No production caller
  passes it** (`registry-work-order-lime.ts`, `crop-completion-harvest.ts`,
  `observe.ts`, `observe-views.ts`, `observe-alerts.ts` all omit it), so the
  three-season rule and its disclosure are unreachable. (`F-LP-07`)
- On the default zoned path `field.lime` is never stamped (`F-LP-01`), so even
  the 274-day window can never start.

## Technical support vs economic result

- **Technical support: partial.** All stages exist and the pH channel reaches
  quality and harvest grading, but the application settlement is broken
  (`F-LP-01`) and the stale rule cannot mature.
- **Economic result: not established.** No fixed-seed 365-day run was
  executed. Source math shows the default opening lacks the pH deficiency the
  persona is built to correct, so seed 1 profitability cannot be inferred and
  no generic reference-year profitability is claimed.

## Second-cycle repeatability

- A second application cycle requires `field.lime` to be stamped and the
  inventory debited; both are broken on the zoned path. Even if fixed, the
  opening pH (6.5) means the second cycle is a cost with no sufficiency gain
  until acidification drifts the field below 6.0.

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | all seven tools exist |
| Reachable | Pass | tested / recommended / ordered / applied / read |
| Executed | Partial | pH applied but not settled on zoned fields |
| Effective | Partial | `phQualityFactor` 1.0 at opening; no headroom |
| Observable / recoverable | Partial | see `01-orientation.md` |
| Settled / durable | **Fail** | zoned lime never debits inventory or expense |
| Repeatable / economical | **Not established** | no runtime probe; zero opening headroom |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Opening pH 6.5 and optimal band 6–7 | source-verified | `src/farmbench/engine/scenario.ts#startingSoil`, `src/farmbench/engine/soil.ts#PH_OPTIMAL_BAND` |
| Acidification cap and rate | source-verified | `src/farmbench/engine/soil.ts#acidificationPhDelta`, `src/farmbench/engine/crop-operations.ts` (caller) |
| Spreader/kit/lime costs and lead time | source-verified | `catalog/data/equipment.json`, `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`, `catalog/data/products/soil_amendment.json` |
| Staleness defaults and unreachable three-season branch | source-verified | `src/farmbench/engine/soil-grading.ts#LIME_STALE_SEASONS`, `#LIME_STALE_DAYS`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#limeStaleStatus`; all callers omit `staleAfterDays` |
| `field.lime` never stamped on zoned completion | source-verified | `src/farmbench/engine/crop-zone-commit.ts` (no `lime` write), `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` |
| Class ceiling separate | source-verified | `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` |
