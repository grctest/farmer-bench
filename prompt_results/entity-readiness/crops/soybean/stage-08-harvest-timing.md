# Stage 08 - Harvest timing: right, too early, too late

**Stage question.** With a Sep 25 - Nov 15 window, typical 13-18% field moisture, 13% ideal market moisture, 11-13% safe storage, 60 lb/bu, an 18% severe gate and a per-point shrink, do `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor` (the soybean 0.5 bu/ac-per-point rule) and `lodgingLossFactor` reach settlement and `get_field_status`, and can the agent see a drydown forecast before booking the combine? Are early harvest (high moisture, drying bill, shrink, immature dockage) and late harvest (shatter, pod drop, wet-autumn sprout, mud) both priced?

**Path reality.** Whole-field harvest settlement consumes the calibrated moisture estimate, the EMC ceiling and the soybean shatter curve. Zone harvest uses no moisture input at all and no shatter.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field` accepts no moisture claim (state-derived); status publishes the moisture forecast. |
| Reachable | Pass | source-verified | Harvest is phase `*` once the stand is mature. |
| Executed | Partial | source-verified | Whole-field settlement runs the moisture/shatter math; zone settlement does not. |
| Effective | Partial | source-verified | Whole-field loss/value responds to moisture and delay; zone lots carry null moisture. |
| Observable & recoverable | Pass | source-verified | `predictedHarvestMoisture` (7-day), harvest window run days, sprout risk. |
| Settled & durable | Partial | source-verified | Whole-field lot stores moisture/grade; zone lot stores none. |
| Repeatable & economical | Pass | source-verified | Seeded weather drives the same estimate. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Grain profile: typical 13-18, ideal 13, safe 11-13, severe 18, shrink 3%/point, 60 lb/bu | `src/farmbench/catalog/data/grain-handling.json` soybean profile | source-verified | Confirmed |
| Field harvest moisture estimate | `src/farmbench/engine/harvest-moisture.ts:30-54` (`estimateFieldHarvestMoisturePct`), `:136-174` (humidity/VPD variant) | source-verified | Confirmed |
| Calibrated estimate with soybean EMC ceiling | `harvest-moisture.ts:270-315`, EMC at `:301-315` | source-verified | Confirmed |
| Consumed by harvest settlement | `src/farmbench/engine/crop-completion-harvest.ts:527-534` via `src/farmbench/engine/crop-completion.ts:597-690` (`estimateHarvestMoisture`) | source-verified | Confirmed |
| Moisture-coupled loss | `harvest-moisture.ts:373-402`; applied at `crop-completion-harvest.ts:576-587` (dry-shatter leg disabled at `:584` to avoid double counting) | source-verified | Confirmed |
| Soybean shatter 0.5 bu/ac per point below 11% | `src/farmbench/engine/calibrated-weather.ts:497-510`, `:558-568` (`soybeanShatterBushelsPerAcre`); applied at `crop-completion-harvest.ts:588-602` (floor 0.5, cap 50% of biological yield) | source-verified | Confirmed |
| Generic shatter curve | `src/farmbench/engine/timing-curves.ts:720-742` (`shatterLossFactor`), used at `crop-completion-harvest.ts:601` for non-soybean | source-verified | Confirmed |
| `lodgingLossFactor` is advisory | `timing-curves.ts:743-...`; labelled advisory at `:1161-1172` (`ADVISORY_LOSS_FACTOR_LABELS`), surfaced at `src/farmbench/engine/observe-alerts.ts:1508-1511` | source-verified | Prompt cites it as a live settlement input; it is not |
| Live lodging loss is `lodgingStressFactor` | `src/farmbench/engine/yield.ts:171-177`, applied at `agronomy.ts:1751` | source-verified | Confirmed |
| `drydownMoisture` / `moistureDiscountCents` | `src/farmbench/engine/harvest.ts:250-271`, `:300-325`; preview at `:1021-1038` (`moistureSettlementPreview`) | source-verified | Preview only - cash dockage is elevator scale shrink/drying fee |
| Moisture preview published | `src/farmbench/engine/observe-views.ts:816-854`; `src/farmbench/tools/registry/logistics.ts:1860-1863`, `:2077-2083` | source-verified | Confirmed |
| 7-day drydown forecast in field status | `src/farmbench/tools/registry/w3-read-tools.ts:134-211` (`predictedHarvestMoistureFor`); called at `src/farmbench/tools/registry/observability.ts:1152-1160` | source-verified | Confirmed |
| Harvest window published | `observability.ts:1005-1053` (`harvestWindowRunDays`) | source-verified | Confirmed |
| Soybean harvest window is not a hard gate | `src/farmbench/tools/registry-work-order-harvest.ts:322-333` (only `dry_bean`, `sugar_beet` or year-offset harvests are gated) | source-verified | Advisory warning only for soybean |
| Late/early penalties | `crop-completion-harvest.ts:549` (`daysDelayed`), `:576-587` (wet/over-dry/delay loss), `:588-602` (shatter) | source-verified | Confirmed on whole-field path |
| Zone harvest has no moisture/shatter | `src/farmbench/engine/crop-zone-commit.ts:488-512` (no moisture passed); `src/farmbench/engine/crop-zones.ts:1092` (`moisture = input.moisturePct ?? null`) | source-verified | Divergence |

## End-to-end trace

- **Public tools:** `harvest_field` (`field-work.ts:628`), `get_field_status`, `manage_storage` (drying), `sell_spot` (shrink/drying fee at sale).
- **Schema / registration / availability:** registry entries; harvest requires a mature stand.
- **Handler:** `createHarvestWorkOrder` gates maturity, trafficability, frost, header; settlement runs in the scheduler.
- **Engine mutation:** `applyHarvestCompletion` derives harvest moisture from the stand and seeded weather, applies loss/shatter, stores moisture/grade/value on the lot, stamps the wet-holding clock above the safe ceiling, and writes field history.
- **Scheduler / Night:** `src/farmbench/engine/scheduler/index.ts:2495` calls completion; the market Night pass advances wet clocks and shrink.
- **Observation:** predicted 7-day moisture, harvest window, sprout risk (for winter wheat only at `observability.ts:1057-1072`).
- **Ledger / NAV:** drying fee and shrink settle at the elevator (`sell_spot`/`settle_elevator`), not at harvest.
- **Invariants:** wet-holding clock validity (`state/invariants.ts:742-784`).

## Source-verified specifics

- The soybean shatter loss is per point below 11%: 0.5 bu/ac at 10%, 1.0 bu/ac at 9%, then capped at 50% of the biological yield in the settlement expression.
- `moistureCoupledHarvestLossPct` charges 0.4 points of loss per point above safe moisture, 0.5 per point below the dry-shatter threshold (disabled for grain here), and 0.3 per delayed day.
- The wet-holding clock is stamped at harvest for every grain lot above its safe ceiling with a published short-term window (`crop-completion-harvest.ts:1491-1509`, `drying.ts:1301`).

## Gaps

- **High (SBA-01):** zone harvest stores no moisture, so the entire early/late pricing chain (drying, shrink, severe gate, wet clock) does not apply to the default path.
- **Medium (SBA-08):** the soybean harvest window is advisory; the same order gate hard-refuses dry bean and sugar beet outside their windows.
- **Low:** the prompt's "3¢/bu-per-point shrink" is inaccurate - the catalog shrink is 3 **percent of quantity** per moisture point (`elevator.ts:251-290`), worth ~34.5¢/bu per point at 1,150¢/bu.
- **Low:** the prompt lists `lodgingLossFactor` as consumed at settlement; it is advisory (`timing-curves.ts:1161-1172`) and live lodging is `lodgingStressFactor`.
- **Low:** `moistureDiscountCents` is a preview helper, not the cash dockage authority.
