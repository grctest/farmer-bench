# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree for `prompts/sales-prompts/02-report-day-announcement-farmer.md`, with fixed-seed runtime probes.

## Evidence classes

- `source-verified`: file/symbol presence, export status, identifier occurrences across `src/farmbench`, and the live-caller chain.
- `runtime-probed`: fixed-seed (`--seed 1`) engine or dispatcher probe whose observed output is recorded in the stage documents and below.

## Source symbol anchors

| Anchor | File present | Exported | Occurrences in `src/farmbench` | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` | yes | yes | 7 | `advanceMarketRhythmNight`, `marketRhythmStatus`, `marketRhythmAlerts`, calendar tool |
| `src/farmbench/engine/market-rhythm.ts#reportStepBps` | yes | yes | 2 | `advanceMarketRhythmNight` (`market-rhythm.ts:225`) |
| `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` | yes | yes | 3 | `createFinanceSystem` (`finance-system.ts:185`) |
| `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` | yes | yes | 6 | `createSession` (`dispatcher.ts:436`), `manage_markets` enable (`tools/registry/market-rhythm.ts:69`) |
| `src/farmbench/engine/market-rhythm.ts#marketRhythmStatus` | yes | yes | 5 | `get_input_market` (`markets.ts:2580`), calendar tool |
| `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` | yes | yes | 5 | `buildObservation` (`observe-views.ts:7634`), calendar tool |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | 7 | `createStandardSystems` → `createSession` |
| `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | yes | yes | 3 | `tools/registry.ts:141` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 | `spotQuoteForLot`, `sell_spot` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 23 | `get_observation` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes (tool name) | n/a | 57 | dispatcher registry |
| `src/farmbench/engine/markets.ts#stepMarketPrices` | yes | yes | 7 | `createMarketSystem` |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | yes | yes | 16 | `get_spot_quote`, `sell_spot`, `manage_markets bid` |

## Source files cited

- `src/farmbench/engine/market-rhythm.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/market-rhythm.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/season/attempt.ts`
- `src/farmbench/catalog/data/crops/corn.json`, `soybean.json`, `winter_wheat.json`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md#Markets and risks#Market report rhythm` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `README.md` | yes |

## Fixed-seed probes executed

All probes use seed `1` unless noted (seed `4` is a supplementary favorable-direction check).

| Probe | Command | Key observed result |
|---|---|---|
| Schedule, bounded step, 365-day finance loop | `bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-report-calendar-365.ts` | 4 rows with bands 90/120/180/140; seed-1 steps −30/−34/−91/−83 (all in band); 365 finance nights apply all four reports on days 90/190/210/250 with notices; raw un-stamped state applies 0; default session `enabledBy: createSession`; day-85 observation alert `marketrhythm:planting_intentions` |
| Dispatcher report night + sale + forged price | `bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-dispatcher-report-sale.ts` | day-90 report applied through `end_phase` (corn 470→469, `appliedReports: ["planting_intentions@0"]`, notice emitted); forged `priceCents: 999999` → `INVALID_SALE` / `CALLER_PRICING_IGNORED`, cash unchanged; legitimate 100 bu sale: gross 46,000, friction 115, cash +45,885, standing 50→51, NAV −115, ledger balanced; seed-1 book-600 variant 47,000→46,900; seed-4 +20 bps variant quote 464→465 but effective 460 (book cap) |
| Harvest vs report calendar | `bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-harvest-vs-report-calendar.ts` | opening crop lots 0; corn harvest days 263–314, soybean 268–319, winter wheat 186–201 `year_offset: 1`; no report day has a year-0 harvestable target crop (`firstYearReachableReportSales: []`) |

## Summary

- Anchors checked: 13; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references unresolved: 0.
- Evidence classes present: both `source-verified` and `runtime-probed`.
- Scope boundary: the day-90 report night and sale were exercised through the real dispatcher; the 365-day schedule was exercised through the live finance-system caller (a full 1,460-phase dispatcher walk was not run in this environment, ~2 s per phase).

## Implementation verification (2026-12-31)

Re-verified after the implementation changes. Original audit evidence above is
kept intact.

### Commands run and results

| Command | Result |
|---|---|
| `bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-report-day-fixed.ts` | PASS. Seed 1: `steps +30, -34, +40, -96, +83`; `harvestReachableReports: ["supply_demand@300:corn","supply_demand@300:soybean"]`; `calendar.asOf {yearIndex:0, day:91, phase:"evening"}`; pre quote `priceCentsPerUnit: 460` (book-capped, `bookCapped: true`), post-report quote `marketQuoteCentsPerUnit: 469` / `priceCentsPerUnit: 469`, `sell_spot` code `OK`, `effectivePriceCentsPerUnit: 469`, `grossRevenueCents: 46900`. Output saved to `probes/probe-report-day-fixed.seed1.out` |
| `bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-report-calendar-365.ts` | PASS. Five reports with `supply_demand` at day 300; seed-1 steps `+30, -34, +40, -96, +83`; 365-night finance loop applies all five reports on days 90/126/190/210/300 with notices; raw un-stamped state applies 0; calendar includes `asOf` |
| `bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-harvest-vs-report-calendar.ts` | PASS. `firstYearReachableReportSales: ["supply_demand@300:corn","supply_demand@300:soybean"]` |
| `bun test tests/unit/agent-sales-readiness-v2-report-day-announcement.test.ts` | PASS 7/7. Covers F1 (harvest-aligned report), F2 (favorable report pays post-report quote; quiet counterfactual stays book-capped), F3 (both signs across seeds 1–4), F4 (shared quote/effective field pair across `get_spot_quote` and `sell_spot`), F5 (`asOf` on status + calendar), F6 (finance Night caller via `end_phase`), F7 (tool descriptions) |
| `bun test tests/unit/engine/market-rhythm.test.ts` | PASS 19/19 (day-250 fixtures updated to day 300; alert fixture day 245 → 295) |
| `bun test tests/unit/engine/enh-slice-07b.test.ts` | PASS (day-250 fixture updated to day 300) |
| `bun test tests/unit/agent-sales-readiness-v2-price-spike-event-farmer.test.ts` | PASS (book-cap lift regression still holds) |
| `bunx biome format --write tests/unit/agent-sales-readiness-v2-report-day-announcement.test.ts` | PASS (one file formatted) |
| `lat check` | No `events-markets` errors from the edited section; repository baseline still reports its pre-existing 302 errors elsewhere |

### Notes

- `probe-dispatcher-report-sale.ts` still fails its `sell_spot` step with
  `DELIVERY_REQUIRED` because the current tree enforces physical delivery by
  default and that older probe creates an undelivered synthetic lot. The
  post-implementation `probe-report-day-fixed.ts` and the new regression test
  use an elevator-delivered lot and exercise the full sale settlement; the old
  probe file was left unchanged as audit evidence.
- Pre-existing, unrelated failures observed in the touched neighbourhood:
  `enh-wave-d-market-notices-compliance.test.ts` compliance requirement test and
  `tool-dispatcher-continued.test.ts` manual-clock fixtures (state clock
  invariant `state clock tick/day/phase dimensions disagree`). Neither is
  caused by these changes.
- New artifacts: `probes/probe-report-day-fixed.ts`,
  `probes/probe-report-day-fixed.seed1.out`,
  `tests/unit/agent-sales-readiness-v2-report-day-announcement.test.ts`.
