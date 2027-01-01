# Findings and fixes

Derived on 2026-12-28 from the current tree for `prompts/sales-prompts/02-report-day-announcement-farmer.md`. Every finding cites either a file/symbol with its live-caller chain or a fixed-seed (`--seed 1`) probe result.

## Severity-ranked findings

### F1 — High — No crop inventory exists on any report day in a 365-day first season

- **Where:** `src/farmbench/engine/market-rhythm.ts:22-40` (`MARKET_REPORTS`: days 90/190/210/250) vs catalog harvest windows (`src/farmbench/catalog/data/crops/corn.json`, `soybean.json`, `winter_wheat.json`) and opening inventory (`src/farmbench/engine/scenario.ts:170-205`).
- **Live chain:** `MARKET_REPORTS` → `advanceMarketRhythmNight` (`market-rhythm.ts:209`) → `createFinanceSystem` (`finance-system.ts:185`); the only way to monetize a quote is `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`) → `sellSpotLot`, which requires an inventory lot.
- **Evidence (`probe-harvest-vs-report-calendar.ts`, seed 1):** `openingCropLots: 0`; opening inventory is diesel, layer-ration, straw-bedding and spare-parts. `firstYearReachableReportSales: []`: corn harvest opens day 263 and soybean day 268 (all reports before harvest), winter wheat harvest is `year_offset: 1` (day 186–201 of the following year), and no report covers barley. The only near-edge is `corn_early` (harvest opens day 248), which leaves days 248–249 before the day-250 `supply_demand` report.
- **Impact:** the report-day-announcement farmer has nothing to sell after any of the four announcements in the audited 365-day season. The schedule is a year-2+/carryover mechanic, not a year-1 one.
- **Fix:** place at least one announcement after harvest. For example, change `MARKET_REPORTS`'s `supply_demand` row from `day: 250` to `day: 300` (or add a fifth fixed `harvest_stocks` report at day 300 covering `corn`, `soybean`, `wheat` and keep the four named reports). Update `lat.md/events-markets.md#Market report rhythm` and `lat.md/information-programs.md` and add a regression assertion that at least one report day falls at or after the earliest harvest start of its target crop.

### F2 — High — Favorable report gains are clipped at the lot's stored book value

- **Where:** `src/farmbench/engine/market-sale-paths.ts:878-882` (`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`) → `src/farmbench/engine/markets.ts:860` (`spotQuoteForLot`) and `markets-tool-sell-spot.ts:632` (`sell_spot`); book stamp `src/farmbench/engine/crop-completion-harvest.ts:1550`; NAV at `src/farmbench/engine/scoring.ts:852-856`.
- **Live chain:** `advanceMarketRhythmNight` writes `pricesCents`/`basePricesCents`; `sell_spot` → `settledLotPriceCents` caps the payable at `min(book, quote)`; `computeNav` values inventory at `lot.valueCents`; nothing marks stored grain to the report-shifted market.
- **Evidence (`probe-dispatcher-report-sale.ts`):**
  - seed 1, book 460c: quote 470 → 469 (no-report vs report), effective price 460, gross 46,000 either way — the −30 bps report is absorbed by the cap.
  - seed 1, book 600c: quote 470 → 469, gross 47,000 → 46,900 (−100c) — the adverse report passes through.
  - seed 4, +20 bps report, book 460c: quote 464 → 465, effective price 460, gross unchanged 46,000 — the favorable report is clipped.
- **Impact:** the timing edge is one-sided. Good news cannot be monetized above cost basis; bad news below book is paid in full. A pure report-timing sale is structurally unprofitable.
- **Fix (both sides):**
  1. Mark stored grain lots to the latest close each Night (in the storage pass in `market-system.ts` around the lot revaluation at `market-system.ts:705`) or at quote time, so `lot.valueCents ≈ quantity × market quote`; or split `costBasisCents` from `marketValueCents` and have `settledLotPriceCents` settle at the engine market quote while using cost basis only for P&L bookkeeping.
  2. Keep the caller-price guard in `markets-tool-sell-spot.ts:243-254` — the fixed price must remain engine/state-derived, not caller-specified.
  3. Add a regression test: with a favorable report seed and a stored lot, `sell_spot` must pay the post-report quote (above the pre-report quote) and the ledger must balance.

### F3 — Medium — Seed 1's reports are 4/4 bearish, so the "sell after a favorable announcement" rule never triggers

- **Where:** `src/farmbench/engine/market-rhythm.ts:85-102` (`reportStepBps` draws one stream value per report/day and signs it by the draw).
- **Live chain:** `advanceMarketRhythmNight` → `reportStepBps` on every report night.
- **Evidence (`probe-report-calendar-365.ts`):** seed 1 steps are `-30, -34, -83, -91`; seed 4 is `+20, +48, -13, -51`.
- **Impact:** the canonical seed cannot exercise the persona's action branch; an agent following the stated policy idles for the whole year and may conclude the calendar was not worth watching.
- **Fix:** balance or rotate the published sign (for example draw the direction from a year/report coordinate with alternating sign, or make the sign a deterministic mirror of the report index) and add a test asserting both signs occur across a small seed set. Keep the magnitude bounded by `bandBps`. Also document that `--seed 1` is a bearish report year.

### F4 — Medium — `priceCentsPerUnit` means different things in `get_spot_quote` and `sell_spot`

- **Where:** `src/farmbench/tools/registry/quotes.ts:110-160` (`priceCentsPerUnit` = settled/book-capped, `marketPriceCentsPerUnit` = raw quote) vs `src/farmbench/tools/registry/markets-tool-sell-spot.ts:915-925` (`priceCentsPerUnit` = raw quote, `effectivePriceCentsPerUnit` = settled).
- **Evidence (`probe-dispatcher-report-sale.ts`):** `get_spot_quote` returned `{priceCentsPerUnit: 460, marketPriceCentsPerUnit: 469}` while `sell_spot` returned `{priceCentsPerUnit: 469, effectivePriceCentsPerUnit: 460}` for the same lot on the same day.
- **Impact:** an agent comparing "priceCentsPerUnit" before and after the report sees 460 → 460 (no effect) or mis-computes proceeds; the report move is only visible in `marketPriceCentsPerUnit`/`pricesCents`.
- **Fix:** use one naming pair on both tools (e.g., `marketQuoteCentsPerUnit` and `effectivePriceCentsPerUnit`), and state the book cap and both values in the `sell_spot`/`get_spot_quote` descriptions.

### F5 — Low — Calendar/status readout omits the current day and phase

- **Where:** `src/farmbench/engine/market-rhythm.ts:166-190` (`marketRhythmStatus`); `src/farmbench/tools/registry/market-rhythm.ts:73-82` (`manage_markets action=calendar`).
- **Evidence (`probe-dispatcher-report-sale.ts`):** the calendar emits `nextReport.daysUntil` (relative) and no `asOf` clock; the current day/phase must come from `get_observation` (`observe.ts`/`observe-views.ts`).
- **Fix:** add `asOf: {yearIndex: state.clock.yearIndex, day: state.clock.day, phase: state.clock.phase}` to `MarketRhythmStatus` and to the calendar response, so one call is self-contained.

### F6 — Low — No regression test pins the finance-system → `advanceMarketRhythmNight` caller

- **Where:** `src/farmbench/engine/finance-system.ts:185` is the only live caller; tests (`tests/unit/engine/market-rhythm.test.ts`, `enh-slice-07b.test.ts`, `enh-wave-d-market-notices-compliance.test.ts`) call the helper directly.
- **Evidence:** `rg -n "advanceMarketRhythmNight" tests` finds only direct helper tests; the 365-night probe exercised the finance path but no committed test does.
- **Impact:** a refactor could drop line 185 and leave all unit tests green while the report silently stops firing in play.
- **Fix:** add an integration test that builds a session at day-90 night, runs a night tick (`endPhase`/dispatcher `end_phase`), and asserts `appliedReports` contains `planting_intentions@0`, the notice exists, and corn moved by the seeded step.

### F7 — Low — The report lands after the same-day close and limit-order sweep

- **Where:** `src/farmbench/engine/tick.ts:26-43` (markets before finance); `settleLimitOrdersNight` in `src/farmbench/engine/market-system.ts:577`; `advanceMarketRhythmNight` in `finance-system.ts:185`; close-history guard `market-rhythm.ts:247-266`.
- **Evidence:** `probe-dispatcher-report-sale.ts` day-90 night moved prices after the day-90 close was recorded; the report was visible on day 91 morning, and the day-90 close-history row kept the pre-report price.
- **Impact:** an agent placing a limit order for the report evening does not capture the report; it fills at the pre-report close. This is intentional according to the code comment, but it is not stated in the agent-facing tool descriptions.
- **Fix:** document the next-morning timing in `manage_markets`/`place_limit_order` descriptions (and in `lat.md/events-markets.md`), or move the report application before `settleLimitOrdersNight` if same-night limit fills are the intended behaviour.

### F8 — Info — The raw engine state stays un-stamped; `disableMarketRhythm` is a session-only opt-out

- **Where:** `src/farmbench/runner/dispatcher.ts:252` (`SessionOptions.disableMarketRhythm`), `dispatcher.ts:425-436` (`createSession` stamping).
- **Evidence:** `probe-report-calendar-365.ts`: `rawRunRhythmSeam: null`; default session `enabledBy: "createSession"`; a 365-night loop on the raw state applies 0 reports. `rg -n "disableMarketRhythm" src/farmbench` finds no production caller besides the dispatcher option.
- **Impact:** the named suspect seam ("optional and off by default") is closed for every session-backed run; only a raw engine loop or an explicit opt-out loses the effect.
- **Fix:** no runtime change required. Optional documentation note in `lat.md/events-markets.md` that the seam is stamped at session creation, and that benchmark/play paths never pass the opt-out.

## Zero-caller check for symbols named in the docs

| Symbol | Live caller | Status |
|---|---|---|
| `MARKET_REPORTS` | `advanceMarketRhythmNight`, `marketRhythmStatus`, `marketRhythmAlerts`, `manage_markets` calendar | live |
| `reportStepBps` | `advanceMarketRhythmNight` (`market-rhythm.ts:225`) | live |
| `advanceMarketRhythmNight` | `createFinanceSystem` (`finance-system.ts:185`) | live |
| `enableMarketRhythm` | `createSession` (`dispatcher.ts:436`), `manage_markets` enable (`tools/registry/market-rhythm.ts:69`) | live |
| `marketRhythmStatus` | `get_input_market` (`markets.ts:2580`), `manage_markets` calendar | live |
| `marketRhythmAlerts` | `buildObservation` (`observe-views.ts:7634`), `manage_markets` calendar | live |
| `appendBoundedMarketNotices` | `market-rhythm.ts:279`, `market-system.ts:542,1876,...` | live |
| `cashBidCents` | `manage_markets` bid | live |
| `weightClassAdvice` | `manage_markets` weight | live |
| `supplyShockReadContext` | `market-advice.ts:316`, `advanced-systems.ts:380` | live |
| `createFinanceSystem` | `createStandardSystems` → `createSession` | live |
| `buildObservation` | `get_observation` | live |

No zero-caller symbol was found in this slice. The named suspect seam (rhythm off by default) is handled by `createSession`; the remaining blockers are the calendar/harvest mismatch (F1) and the book-value cap (F2), not missing wiring.

## Implementation status (2026-12-31)

All findings are implemented and verified in the current tree. The original
audit evidence above is preserved verbatim; this section records the changes
and fresh evidence.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` (moved `supply_demand` from day 250 to day 300, inside the year-0 corn/soybean harvest window) | `probe-harvest-vs-report-calendar.ts` → `firstYearReachableReportSales: ["supply_demand@300:corn","supply_demand@300:soybean"]`; new test `F1 report calendar is harvest-aligned`; updated day-250 fixtures in `tests/unit/engine/market-rhythm.test.ts`, `enh-slice-07b.test.ts`, `enh-wave-d-market-notices-compliance.test.ts` |
| F2 | High | Implemented and verified | `src/farmbench/engine/market-rhythm.ts#MarketRhythmState.appliedCropBps`; `src/farmbench/engine/markets.ts#reportLiftedCrop`; `src/farmbench/engine/markets.ts#spotQuoteForLot`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot` passes `bookValueIsCostBasisOnly` when the crop's current-year report lift is positive) | `probe-report-day-fixed.ts` → seed 1 pre quote 460c capped, post-report quote 469c, `sell_spot` OK at 469c, gross 46,900c; new tests `F2 favorable report reaches cash` and `a quiet (rhythm-disabled) lot stays book-capped`; caller-price guard unchanged |
| F3 | Medium | Implemented and verified | `src/farmbench/engine/market-rhythm.ts#reportStepBps` (direction alternates by published schedule index; magnitude stays the seeded draw inside `bandBps`) | `probe-report-calendar-365.ts` seed 1 steps now `+30, -34, +40, -96, +83`; new test `F3 report directions are balanced and bounded` across seeds 1–4 |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/markets.ts#SpotLotQuote` now publishes `marketQuoteCentsPerUnit` and `effectivePriceCentsPerUnit` beside the legacy `marketPriceCentsPerUnit`/`priceCentsPerUnit`; descriptions in `quotes.ts#get_spot_quote` and `markets-tool-sell-spot.ts#sell_spot` state both values and the book cap | New F2 test asserts `get_spot_quote` and `sell_spot` return the same `marketQuoteCentsPerUnit` and `effectivePriceCentsPerUnit` |
| F5 | Low | Implemented and verified | `src/farmbench/engine/market-rhythm.ts#MarketRhythmStatus` / `marketRhythmStatus` add `asOf: {yearIndex, day, phase}` for enabled and disabled states (calendar and `get_input_market` inherit it) | New test `F5 calendar reports its own clock position`; `manage_markets action=calendar` output includes `asOf` |
| F6 | Low | Implemented and verified | No engine change needed; regression test pins the live caller `src/farmbench/engine/finance-system.ts` → `advanceMarketRhythmNight` | New test `F6 finance Night caller advances the report` drives `end_phase` across the day-90 night and asserts `planting_intentions@0`, `appliedReportBps`, notice and the seeded price move against a rhythm-disabled counterfactual |
| F7 | Low | Implemented and verified | `src/farmbench/tools/registry/market-rhythm.ts` (`manage_markets` description) and `src/farmbench/tools/registry/markets.ts` (`place_limit_order` description) document that a report lands after the same-day close and limit sweep and is visible next morning; `lat.md/events-markets.md` updated | New test `F7 report timing is documented` |
| F8 | Info | Implemented and verified (documentation) | `lat.md/events-markets.md` states the seam is stamped at session creation, that no shipped benchmark/play path passes `disableMarketRhythm`, and that a raw run without a session keeps the seam absent | Source-verified; no runtime change needed |

### Intentional behaviour changes

- `MARKET_REPORTS`: `supply_demand` moved from day 250 to day 300, so one
  year-0 report falls after corn/soybean harvest and a first-season farmer has
  saleable grain to trade into it.
- `reportStepBps`: direction now alternates with the published schedule index
  (even reports lift, odd reports fall) while the magnitude stays the seeded
  draw bounded by the report's band. Every seed/year has both directions; the
  old "seed 1 is all bearish" property is gone.
- The spot quote now treats the engine quote as the price authority above the
  lot's harvested cost basis once a favorable report has lifted that crop in
  the current year (matching the existing price-spike and ranked-elevator
  paths). Before any report lift the `min(book, quote)` cap still applies, so
  non-report sale paths keep their previous economics.
- `marketRhythmStatus` now carries `asOf`; the seam carries `appliedCropBps`.

### Blocked

None. Every finding was implemented and verified locally.
