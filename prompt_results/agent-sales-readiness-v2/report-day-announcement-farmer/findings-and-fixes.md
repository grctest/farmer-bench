# Findings and fixes - report-day announcement farmer

Severity is ranked for this sales/valuation lens on a 365-day agent season. Each finding cites a file/symbol pair with its live-caller chain, or a fixed-seed probe.

Legend: **S1** blocks the persona, **S2** materially weakens it, **S3** correctness/robustness, **S4** observability/docs.

---

## F1 - S2 - Book value caps the upside of a favorable report

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (payable `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`, lines ~694-698).
- **Live chain:** `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`) -> `src/farmbench/engine/markets.ts#sellSpotLot` -> `#spotQuoteForLot` -> `settledLotPriceCents`; book value per unit comes from `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (`crop.base_price.amount_cents * settledValueFactor - dockage`, lines 1465-1469).
- **Observed:** a report that raises the quote above book pays book (no gain); a report that lowers the quote below book pays the quote (full loss). On seed 1 every report is bearish (probe: -30/-34/-83/-91 bps), so holding through reports is strictly negative for a capped lot.
- **Fix:** in `settledLotPriceCents`, when the market quote is the post-report authority, let it be the payable leg for ordinary lots (e.g., `Math.max` bounded by a published premium cap) instead of truncating at static book; or mark inventory NAV to a bounded market value in `scoring.ts#computeNav`; or book harvest lots at the live quote rather than the static catalog base. Any of these makes a favorable announcement payable.

## F2 - S2 - Livestock-on-feed report reprices keys nothing settles against

- **Where:** `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` (`livestock_on_feed`, day 210, crops `['cattle','hog']`); prices exist via `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (cattle/hog rows).
- **Live chain:** `advanceMarketRhythmNight` steps `pricesCents.cattle/.hog`; no outlet reads them (grep of `src/` finds no `marketPrice(...,'cattle'|'hog')` consumer); livestock sales price through `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` and `src/farmbench/engine/livestock-value.ts`.
- **Observed:** the day-210 announcement moves a quote with no cash, receivable, NAV or standing effect - a cosmetic report.
- **Fix:** either consume the stepped livestock quote in a live livestock sale seam (bounded multiplier through `livestockSaleGate`/processor payout), or remove `livestock_on_feed` from `MARKET_REPORTS` until such a seam exists. Add explicit livestock units to the profiles.

## F3 - S3 - `appliedReports` invariant cap of 24 breaks year 7+

- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertMarketRhythmState` (`applied.length > 24` throws), called from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 204).
- **Live chain:** `advanceMarketRhythmNight` appends four markers per year and never prunes; `createSession` always enables rhythm; `farmbench run --years` accepts 1..100 (`src/farmbench/cli/commands/run.ts#runRunCommand`). In year index 6 the day-90 append makes 25 and the night-close invariant throws.
- **Fix:** prune markers older than the current year (keep a per-year summary) or cap at `MARKET_REPORTS.length * (yearIndex + 1)`; keep the uniqueness check.

## F4 - S3 - Report step repeats every year

- **Where:** `src/farmbench/engine/market-rhythm.ts#reportStepBps` - `uniform(seed, 'markets.report', day, 'report:<id>', 0)` has no year index; called from `#advanceMarketRhythmNight` with `clock.day`.
- **Observed:** in year n the coordinate is identical to year 0 for the same report, so each announcement has the same direction and magnitude every year.
- **Fix:** pass `rngPhaseCoordinate(yearIndex, ...)` or an absolute-day coordinate into the `uniform` call (as `stepMarketPrices` does).

## F5 - S3 - `enable` is a no-op for agents; no `disable`; mid-year enable loses past reports

- **Where:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`case 'enable'`), `src/farmbench/engine/market-rhythm.ts#enableMarketRhythm` (early return when the seam exists), `src/farmbench/runner/dispatcher.ts#createSession` (unconditional stamp, lines 418-426).
- **Observed:** in every agent run the seam is already present, so `enable` always reports `enabled: true` without changing state; there is no way to disable or inspect a disabled state; a report day already passed before a mid-year enable is silently skipped (no catch-up, no notice).
- **Fix:** add `action: 'disable'`; have `enable` report `changed` and `nextReport`; either only stamp in `createSession` when configured, or document rhythm as mandatory; on enable, disclose which reports were missed this year.

## F6 - S3 - Raw `createRun` runs silently lose report days

- **Where:** `src/farmbench/engine/facade.ts#createRun` never calls `enableMarketRhythm`; `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` returns early without the seam (line 200).
- **Observed:** any engine-level run that never enters a session has no report days and no notice; the session stamp is the only thing keeping the mechanic alive. This is the prompt's named suspect seam, mitigated rather than removed.
- **Fix:** stamp the seam in `createRun`/`applyRunConfigToState`, or emit a visible notice when rhythm is absent at a report day.

## F7 - S4 - Seven-day report alerts name no enabling tool

- **Where:** `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` returns `{id, kind, message, severity}` only; folded in at `src/farmbench/engine/observe-views.ts` (~5071), where the enabling-tool fallback only parses `call <tool>` from the message.
- **Observed:** a text-only agent sees `"planting_intentions due in 3 day(s)"` with no tool to call.
- **Fix:** add `enablingTool: 'manage_markets'` (or `get_input_market`) to each alert.

## F8 - S4 - `appliedReportBps` is write-only and unbounded

- **Where:** written at `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` (lines 249-252); `#marketRhythmStatus` does not return it; `assertMarketRhythmState` does not validate it.
- **Fix:** expose it in `marketRhythmStatus`/`calendar` and bound it in the invariant.

## F9 - S4 - Rhythm Night overwrites the day's recorded close

- **Where:** `src/farmbench/engine/markets.ts#recordMarketClose` replaces the same `yearIndex`/`day` entry; the evening close already recorded it in `src/farmbench/engine/market-system.ts#createMarketSystem` (lines 512-517), then `advanceMarketRhythmNight` records again at Night.
- **Observed:** `closeHistory` - read by `src/farmbench/engine/marketing-plan.ts#realizedMarketPriceCents` for forecast calibration - carries the post-announcement price for report days.
- **Fix:** tag/skip the history write in the rhythm pass, or record under a separate key.

## F10 - S4 - "Persistent repricing" actually decays 12% per evening

- **Where:** `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` comment (lines 218-220) vs `src/farmbench/engine/markets.ts#stepMarketPrices` (`DAILY_MEAN_REVERSION = 0.12`, reversion toward `profile.basePriceCents * seasonal`).
- **Fix:** correct the comment, or model the report step as a separate persistent level that mean reversion does not target.

## F11 - S4 - `marketReport` observation is labelled forecast/non-settlement

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` (type at line 2982; labelling at 4258-4285) marks the slice `FORECAST_BASIS` and `settlementInput: false`, while the market prices it references are settlement inputs for `sell_spot`.
- **Fix:** split the advisory forecast numbers from the report-calendar/step readout and label each on its own basis.

## F12 - S4 - Seed 1 has no favorable announcement; the persona cannot demonstrate its edge

- **Evidence:** fixed-seed probe of `reportStepBps('1', ...)`: -30 (day 90), -34 (day 190), -83 (day 210), -91 bps (day 250) - all bearish.
- **Observed:** with a symmetric zero-mean draw and the book-value cap (F1), holding through a report is negative expectation on this seed; the rational play is to sell before report days, the opposite of the persona's stated edge.
- **Fix:** treat as a calibration/design decision - either seed the persona with a favorable draw, or publish the direction to informed agents before the step so timing is a skill rather than a coin flip.

## F13 - S4 - Busy-day notice cap can drop the report notice

- **Where:** `src/farmbench/engine/market-rhythm.ts#appendBoundedMarketNotices` shares `MARKET_NOTICE_DAILY_LIMIT = 24` across `NOTICE-MARKET-`, `NOTICE-PRICE-SPIKE-` and `NOTICE-LIMIT-`; the price step and marker are written regardless.
- **Fix:** reserve capacity for report notices, or publish the applied bps in `marketRhythmStatus` so the notice is not the only readout.

## F14 - S4 - `manage_markets` is not marked read-only for its read actions

- **Where:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (one tool, no `readOnly`, no `acceptsDryRun`); reflection admission uses `src/farmbench/tools/registry-types.ts#isReadOnlyTool`.
- **Observed:** `calendar`/`bid`/`weight` cannot be called in the reflection window, and the tool has no dry-run preview.
- **Fix:** split the read actions into a read-only entry, or mark the combined tool appropriately and add dry-run support.

## F15 - S4 (info) - The persona-named counterfactual lens is a static price proxy

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` - `marketLens('report-day-announcement-farmer', 'market.corn price', 520, 310, ['informed','uninformed'])` (lines 1134-1137), defined at lines 718-744 as a lot + `marketTransform` price patch.
- **Observed:** the lens never calls `MARKET_REPORTS`, `reportStepBps` or `advanceMarketRhythmNight`; it is a generic price-difference proxy, so the committed evidence for this persona does not test the report-day mechanic.
- **Fix:** add a lens that drives the real report step (e.g., enable rhythm, set the clock to a report day, compare post-report vs pre-report sale), or rename the lens to what it measures.

## F16 - S4 (docs) - Docs overstate caller-price acceptance

- **Where:** `lat.md/events-markets.md` §Markets and prices ("settles a caller-supplied price ... unless the caller marks it as engine-derived") and `lat.md/crops.md` §Engine-authoritative settlement ("any caller price above twice the quote is overridden unless ... state-derived") vs `src/farmbench/engine/markets.ts#sellSpotLot` (lines 1032-1039, no twice-the-quote rule; every non-state-derived caller price is ignored).
- **Fix:** update both docs to the actual rule.

## F17 - S4 (info) - Opening state hash differs between persisted opening and session opening

- **Where:** `src/farmbench/season/attempt.ts#executeAttempt` opens the managed run with `run.state` (lines 496-509) before `src/farmbench/runner/dispatcher.ts#createSession` stamps a copy (lines 418-426).
- **Observed:** the persisted opening snapshot lacks `marketRhythm`; the live session opening has it. Replay/resume re-stamps, so replay is self-consistent, but hash comparisons across the two will differ. `lat.md/design-decisions.md` §Immutable state discloses the divergence.
- **Fix:** stamp in `createRun` so persisted and session openings agree (same fix as F6).

---

## Severity summary

| Severity | Findings |
|---|---|
| S1 (blocks persona) | none |
| S2 (materially weakens) | F1, F2 |
| S3 (correctness/robustness) | F3, F4, F5, F6 |
| S4 (observability/docs) | F7, F8, F9, F10, F11, F12, F13, F14, F15, F16, F17 |

## What works (no finding)

- Four fixed report days, bounded seeded steps, one live Night caller, once-per-year markers, stable deduped notices, and invariant validation.
- Post-report prices reach `sell_spot`'s engine quote and settle to cash.
- Caller prices are rejected at the tool boundary and ignored at settlement.
- `manage_markets` is registered, reachable in `M/A/E`, and its schema can express `action`, `crop`, `lotId`, `herdId`, `species` and `weightKg`.
- Sales opportunities surface in observation with `spotQuoteCentsPerUnit`, `netQuoteCentsPerUnit`, buyer standing and `enablingTool: 'sell_spot'` before the sale.

## Not run

A full 365-day x 1,460-tick replay was not executed: the operator forbids the test suite for compute reasons. The only runtime probe in this audit was the pure-function `reportStepBps` call quoted in F12/stage 4. All other conclusions are source-verified through the live-caller chains above.
