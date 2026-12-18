# Gate 10 — Repeatable and economical (potato)

Verdict: **Partial / Not fully verified** [source-derived; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | second-season `plant_field`, `start_work_order` (till), `harvest_field`, `store_root_crop`, `sell_spot`/`sell_direct`/`settle_specialty_contract`, `sign_marketing_contract` |
| Registration / availability predicate | phase-gated; `start_work_order` available with a till-capable implement or contractor |
| Handler | scheduler/work-order, field, storage, market handlers |
| Engine mutation | year 2 plant clears/reads persisted `plowRequiredNext`; new stand; new lot |
| Scheduler/Night caller | `advancePhase` year rollover; carry-over; Night passes |
| Persisted state | plow flag cleared by till; prior history; contracts; cellar lots |
| Observation/alert | `plowRequiredAlert`, planting deadline |
| Recovery action | mandatory till before follower plant |
| Buyer/disposal gate | strict contract gate |
| Ledger/NAV settlement | second-season postings on the same ledger; NAV re-marked |
| Exact source symbol | `crop-operations.ts` lines 1999–2016 (till clears flag); `registry-work-order-planting.ts` lines 1466–1492 (`PLOW_REQUIRED`); `field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS` (783) |
| Evidence class | source-derived |

## Technical support

- A second potato season is structurally reachable: day-365 rollover preserves state, a completed till in the new crop year clears `plowRequiredNext`, and only then does `plant_field` admit the follower. Without the till the plant is refused with `PLOW_REQUIRED` and `enablingTool: start_work_order`; nothing throws.
- Guard paths reviewed fail as rejections (`PLOW_REQUIRED`, `FIELD_OCCUPIED`, `NO_CONTRACT`, `CAPACITY_EXCEEDED`, `IMPLEMENT_INCOMPATIBLE`), not harness exceptions. No second season was executed, so no harness-fault claim is made.
- The opening field is zoned, so the second season inherits the zoned-path gaps in F1.

## Economic result (catalog-derived, not realized)

| Line | Value | Basis |
|---|---|---|
| Gross at ceiling | 550 cwt/ac × 1,200¢ = 660,000¢/ac | committed-artifact `potato.json`, `markets.ts` potato profile |
| Gross p10–p90 | 451–649 cwt/ac × 1,200¢ = 541,200–778,800¢/ac | source-derived `SPECIALTY_BAND_SPREAD.potato.yieldSpread = 0.18`, `specialtyCropBand` |
| Seed | 2,200 lb/ac × 28¢/lb = 61,600¢/ac | committed-artifact `seed.json` `seed-potato` |
| Harvest-cost term in stand valuation | 20% × 1,200¢ = 240¢/cwt → 132,000¢/ac at ceiling | source-verified `PROVISIONAL_HARVEST_COST_RATE` |
| Machines | planter 2,600,000¢ + harvester 6,800,000¢ capital, or 58,500¢ + 153,000¢/month lease | committed-artifact `equipment.json` |
| Root store | 475¢/bu-equivalent (`binCapitalCostCentsPerBu` 400–550 midpoint); auto-sized 2× the lot: ≈8,708,000¢ for 10 ac at ceiling, ≈34,833,000¢ for 40 ac | source-derived `rootStoreBuildQuoteCents`, `findOrCreateRootStructure` |
| Contract | none by default → **no sale**; `ware_potato` premium 25¢/unit; direct/CSA +22%, food hub +8%, spot 0% | source-verified |
| Storage band | 1–12% ideal per 30 days, up to 60% warm/wet | source-verified |

The enterprise is viable at catalog prices on gross margin (≈ $6.6k/ac gross vs ≈ $616/ac seed plus a harvest-cost term), but the root-store capital and the strict contract requirement are the two material economic gates. The reference year is not a potato trial: the committed scripted artifact harvested 0 crop lots and all three seeds are unprofitable (`openingNavCents` 35,110,638¢; terminal 12,064,668 / 7,602,436 / 18,512,657¢). No potato counterfactual lens exists in the committed artifact.

Support cost (owner hours, fuel, cellar energy, freight) is tracked separately from revenue in the engine (ledger accounts `labor`, `utilities`, `storage`, `crop_sales`), so technical support and economic viability are reported separately.
