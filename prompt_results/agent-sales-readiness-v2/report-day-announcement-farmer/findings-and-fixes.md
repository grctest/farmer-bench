# Findings and fixes — report-day-announcement farmer (02)

Severity-ranked, file/symbol + live-caller chain. Runtime not re-probed
(operator override); regressions are proposed, not run.

## F-01 · HIGH · Book-value cap truncates favourable report steps at spot outlets

- **Evidence:** payable = `min(bookPerUnit, gradeAdjustedClose)`
  (`src/farmbench/engine/market-sale-paths.ts:609-612`); harvest book =
  catalog base × factor (`src/farmbench/engine/crop-completion-harvest.ts:1349-1353`).
  Chain: finance Night step (`engine/finance-system.ts:201`) → `pricesCents` →
  `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:583-695`) → cap.
- **Fix:** same as audit 01 F-01 — settle at grade-adjusted live close; keep book
  as cost-basis reporting.
- **Regression (+):** lot booked 460c, close stepped 460→468c (+180bps) →
  `sell_spot` revenue reflects 468c grade-adjusted, not 460c.

## F-02 · MEDIUM · Rhythm silently off in raw (non-session) runs

- **Evidence:** stamp only in `createSession` (`src/farmbench/runner/dispatcher.ts:440-448`)
  and `manage_markets action=enable` (`tools/registry/market-rhythm.ts:40-45`);
  `advanceMarketRhythmNight` no-ops when absent (`engine/market-rhythm.ts:88`);
  `buildStartingState` does not stamp (`engine/scenario.ts:799-809`).
- **Fix:** stamp `marketRhythm: {appliedReports: []}` in `buildStartingState`
  (or facade `createRun`), keep `marketRhythmEnabledBy` provenance; call out the
  state-hash change in the commit. Alternatively throw/warn in
  `advanceMarketRhythmNight` when a report day passes unstamped — stamping is cleaner.
- **Regression (+):** raw `createRun` + standard-systems tick to day 91 →
  `appliedReports` contains `planting_intentions@0` and corn/soy prices moved;
  (−) any test asserting raw runs have no `marketRhythm`.

## F-03 · MEDIUM · `reportStepBps` is year-invariant (identical step every year)

- **Evidence:** draw key `(seed,'markets.report',day,'report:'+id)` has no year
  coordinate (`src/farmbench/engine/market-rhythm.ts:66`); report days are fixed
  (`:17-32`), so bps repeat annually.
- **Fix:** pass `yearIndex` into `reportStepBps` and include it via
  `rngPhaseCoordinate(yearIndex, …)` (pattern at `engine/markets.ts:490`);
  update the two call sites (`market-rhythm.ts:98`).
- **Regression (+):** same seed, years 0 and 1 → different `planting_intentions`
  bps (both within band); (−) golden hashes that pin the old draw (update with trailer per README golden rules).

## F-04 · MEDIUM · `livestock_on_feed` report moves quotes no livestock outlet settles against

- **Evidence:** report targets `cattle`/`hog` (`engine/market-rhythm.ts:31`);
  quote keys exist (`engine/markets.ts:336-345`, defaults 150000/45000), but
  livestock settlement prices from catalog products
  (`send_to_processing`, `tools/registry/markets.ts:1331-1439`) and herd state,
  never `pricesCents['cattle']`. Only futures marks read those keys
  (`engine/markets.ts:585-627` via `marketPrice`).
- **Fix:** either wire a cattle/hog spot outlet price basis to the live quote
  (e.g. cull/processor payout per-kg component), or restrict the report's crops
  and document it as futures-only. Wiring is the honest fix for the persona.
- **Regression (+):** day-210 step changes `send_to_processing` payout for a
  weighed feedlot herd by the stepped component; (−) none.

## F-05 · HIGH (shared primary: audit 01 F-02) · Limit fills pay raw close, bypassing grade/book/standing

- **Evidence:** `engine/market-system.ts:1579,1631-1642` + 2× cap
  `engine/markets.ts:872-879`; worst divergence exactly on report nights
  (full step vs book-capped spot).
- **Fix:** fill at `spotQuoteForLot(...).priceCentsPerUnit` (audit 01 F-02).
- **Regression (+):** report-night limit fill == next-evening `sell_spot` price
  for the same lot.

## F-06 · LOW · Calendar/observation surfaces lack structured next-report state

- **Evidence:** calendar action returns reports + alert ids only
  (`tools/registry/market-rhythm.ts:50-53`); observation slice shows count only
  (`engine/observe.ts:3149-3152`).
- **Fix:** add `appliedReports` + `nextReport {id, day, daysUntil, crops, bandBps}`
  to both payloads (pure projections over `MARKET_REPORTS` + clock).
- **Regression (+):** day-85 observation shows `planting_intentions` due in 5d;
  day-91 shows it applied. Also (+) add a committed `report_day_step` mechanic
  scenario (none exists in `docs/reference/scripted-year-baseline.json`).
