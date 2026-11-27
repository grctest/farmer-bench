# Step 3 — Dated occurrences

Compares day-by-day ground truth across two runs of the same seed. **Operator constraint:** no live runs were performed; this comparison is a static, source-derived explanation of which seed-addressed streams drive which days and why two runs of one seed must match. No repeated-seed CLI diffs or golden-test output are attached.

## Why two runs of the same seed must match

1. Every draw is a pure BLAKE2b function of `(seed, stream, day, phase, index)` with injective length framing (`src/farmbench/core/rng.ts:133-145`, `:179-213`). There is no mutable generator state, so call order and interleaving cannot change a value.
2. The `day` and `phase` inputs come from a deterministic clock (`src/farmbench/engine/clock.ts#advancePhase`, `clock.ts:99-130`) and from stable entity ids/catalog order, never from wall-clock or locale (`src/farmbench/core/canonical.ts:165-181`).
3. The same seed runs the same system set in the same order (`src/farmbench/engine/tick.ts:26-43`, `:80-106`, `:113-149`; `src/farmbench/engine/systems.ts:136-211`), so the same multiset of draws executes per tick.
4. Canonical serialization sorts object keys, `Map` entries and `Set` values by UTF-16 code units (`src/farmbench/core/canonical.ts:106-127`, `:146-168`), so identical states produce identical hashes (`canonical.ts:37-45`).

Therefore, for a fixed seed, run A and run B produce the same value for every `(stream, day, phase, index)` coordinate; identical coordinates are consumed by the same systems on the same tick; the resulting states and canonical hashes are identical.

## Source-derived dated-occurrence comparison table

"Run A" and "Run B" are two invocations with the same seed. The values in the *driver* column are the exact coordinates read from source; equality follows from step 2, not from an observed run.

| Occurrence | Dated driver (source) | Stream(s) | Run A vs Run B (same seed) | Cross-seed / cross-year note |
|---|---|---|---|---|
| Daily temperature, precip, solar, wind, humidity on day *d* | `dailyWeather(seed, day)` — `src/farmbench/engine/weather.ts:318-404`; humidity `:413-443` | `weather` | Equal: base record is pure in `(seed, day)` | Base repeats across years; year/regime applied in `weatherForRunDay` (`weather.ts:1465-1502`) |
| Wet/dry Markov state on day *d* | one seed-addressed chain anchor reused for the year — `weather.ts:206-258`, `:209` | `weather` | Equal: anchor from `uniform(seed,'weather',0,'wet-chain-anchor',0)` | Same anchor per seed; regime multipliers are year-dependent |
| Climate regime in year *y* | `climateRegimeForYear` / `climateRegimeStateForYear` — `weather.ts:716-743`, `:852-883`; regime draw `:724`, severity `:867` | `weather` with phases `climate-regime`, `climate-severity` | Equal for same `(seed, y)` | Registered `climate` stream is unused (L-4) but phase separation prevents collision |
| Smoke/lightning flag on day *d* | `workWindowForDay(seed, yearIndex, day)` — `src/farmbench/engine/work-windows.ts:49-76`; cached at Night `labor-system.ts:559`, refreshed via `weather.ts:956-961` | `weather.ops` | Equal **only if the seam is seeded with the run seed**; gap M-1 below | Agent tool `manage_work_windows:enable` can cache day-1 flags from constant `'farmbench'` |
| Event triggers on day *d*, phase *p* | `rollEvents` (`events.ts:129-152`) and `createEventSystem` (`events.ts:230-313`) | `events` | Equal: address `(seed,'events',day,rngPhaseCoordinate(year,phase,'event',id),0)` | Annual `theft-day`/`heat-dome-arm` use `yearIndex` as day coordinate (`events.ts:190`, `:260`) |
| Market close on day *d* | `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)` — `markets.ts:363-438`; wired `src/farmbench/engine/market-system.ts:159-165` | `markets` | Equal: common + per-crop shocks addressed by day/year/crop; idempotent via `lastClose` (`markets.ts:378-380`) | Only steps on `phase === 'evening'` (`markets.ts:377`) |
| Scheduled market-report step on days 90/190/210/250 | `MARKET_REPORTS` + `reportStepBps` — `src/farmbench/engine/market-rhythm.ts:16-32`, `:59-68`; applied once per year in `finance-system.ts:141` | `markets.report` | Equal: `(seed,'markets.report',day,'report:'+id,0)` | Re-applies each year; appliedReports keyed `${id}@${yearIndex}` (`market-rhythm.ts:93`, `:118`) |
| Cash bid noise on day *d* | `cashBidCents` — `market-rhythm.ts:136-152` | `markets.report` | Equal: `(seed,'markets.report',state.clock.day,'bid:'+crop,0)` | Day-only coordinate, so same noise on day *d* of every year |
| Buyer bids / winning bid on day *d* | `auctionBidsFromPrice` from `seedDraws` built with `uniform(seed,'livestock',day,rngPhaseCoordinate(year,phase,'auction',herd.id),index)` — `src/farmbench/engine/livestock-processing.ts:630-655`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:315-329`, `:373-386` | `livestock` | Equal: draws addressed by day/year/phase/herd id | Bids sorted with `compareCodeUnits` tiebreak (`livestock-processing.ts:355-359`) |
| Elevator buyer ranking on day *d* | `elevatorBuyerAlternatives` / offer sort — `src/farmbench/engine/elevator.ts:542-547` | none (catalog/price driven) | Equal: comparator is deterministic (net, wait, code-unit buyerId) | Inspection defect reveal uses `events` stream keyed by lot/day (`elevator.ts:669-675`) |
| Pest pressure on day *d* | `advancePestPressure` — `src/farmbench/engine/pests.ts:22-51` | derived from weather/state | Equal: pure function of pressure + update | Optional wildlife pressure on dedicated `wildlife` stream (`wildlife.ts:163-181`) |
| Yield noise / quality on day *d* | `agronomy.yield_noise` stream registered (`rng.ts:13`); crop quality uses `crop.quality` (`rng.ts:28`) | `agronomy.yield_noise`, `crop.quality` | Equal by the same address invariant | Quality rollup per cell uses `cellRngIndex` (`src/farmbench/engine/spatial/grid.ts:157-166`) |
| Supply shocks / competitor jitter on day *d* | `supply-shocks.ts#createSupplyShockSystem`, `competitor-arena.ts#competitorJitter` | `supply.shocks`, `competitors` | Equal when the same ruleset supplies the same hooks (`systems.ts:100-111`, `:195-200`) | Standard runs do not supply these hooks; see step 5 |
| Canonical state hash at tick *t* | `stateHash` → `canonicalHashCached` — `src/farmbench/engine/facade.ts:343-345`, `src/farmbench/core/canonical.ts:37-55` | n/a | Equal: identical states serialize identically (`canonical.ts:106-168`) | Whole-run pin exists in `tests/golden/noop-run.test.ts:38-71` |

## Where the equality chain can break (all still text-only findings)

- **M-1:** `manage_work_windows:enable` calls `enableWorkWindows(state)` with no seed (`src/farmbench/tools/registry/work-windows.ts:32-37`), whose default parameter is `'farmbench'` (`src/farmbench/engine/work-windows.ts:83-96`). On day 1 the agent can enable the seam before the first climate tick (`src/farmbench/engine/weather.ts:956-961`), caching smoke/lightning from a constant seed; the Night refresh then uses the real seed (`src/farmbench/engine/labor-system.ts:559`). Two seeds share day-1 flags and one seed's flags depend on tool-call ordering.
- **H-1:** two runs without an explicit seed do not share a seed at all (`src/farmbench/settings.ts:150`, `:76-81`; `src/farmbench/cli/commands/run.ts:247-248`).
- **M-2/L-1:** parallel Night-close parity is not proven bit-exact (step 4).

Because command-based validation was intentionally skipped, this table is a source-derived proof sketch, not an empirical diff. No repository file was changed.
