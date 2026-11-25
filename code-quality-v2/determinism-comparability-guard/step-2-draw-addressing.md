# Step 2 — Draw addressing

Confirms each draw is keyed by seed, stream, day, phase and index, so weather on day *d* is stable even if another domain adds or removes a draw.

## Five-coordinate addressing

`src/farmbench/core/rng.ts#uniform` (`rng.ts:97-105`) forwards `(seed, stream, day, phase, index)` to `drawUniform` (`rng.ts:179-213`). `validateCoordinates` (`rng.ts:517-539`) enforces non-empty seed/stream/phase and non-negative safe-integer day/index. The framed input is:

- a cached **prefix** of length-prefixed `[domain, seed, stream]` (`rng.ts:148-171`, domain string `farmbench-rng-v2-blake2b-64` at `rng.ts:149`, `:154`);
- a per-draw **suffix** of length-prefixed `[day, phase, index]` (`rng.ts:188-203`).

`framePart` (`rng.ts:133-145`) writes a big-endian `uint32` length before each part, making the concatenation injective (no ambiguous boundary between coordinates). `drawUniform` hashes with BLAKE2b at 8 bytes (`rng.ts:205`) and converts the high 53 bits to `[0,1)` (`rng.ts:206-212`). Because the hash is stateless, **no call-order dependence exists**: drawing a value for `(s, stream, d, phase, i)` returns the same double whether it is the first draw or the ten-thousandth, and adding a draw in another domain/stream/index cannot perturb it.

The prefix cache (`rng.ts:127-130`, `:165-169`) is bounded at 1024 entries with FIFO eviction and is keyed only by `(seed, stream)`; it stores raw prefix bytes, never draw results. The per-draw path allocates its own suffix buffer (`rng.ts:191-203`), so the cache is output-neutral. This matches the design claim in `lat.md/design-decisions.md#Determinism first` and `lat.md/design-decisions.md#Resource discipline`.

## Distributions are pure over the same address

- `normal` (`rng.ts:216-235`) → `sampleNormal` (`rng.ts:401-434`) uses two domain-separated counter draws `${stream}/${distribution}/radius` and `/angle` (`rng.ts:418-426`).
- `logNormal` (`rng.ts:238-260`) wraps `sampleNormal` with `'log-normal'`.
- `gamma` (`rng.ts:347-357`) → `sampleGamma` (`rng.ts:437-514`) reserves a distinct stream per attempt (`${stream}/attempt/${attempt}`, `rng.ts:478`) and a separate acceptance draw (`rng.ts:494-500`), so rejection-sampling retries are deterministic and cannot consume another domain's counters. The `shape < 1` lift uses `${stream}/lift` and `${stream}/boost` (`rng.ts:456-467`).
- `beta` (`rng.ts:360-398`) splits into `/beta/alpha` and `/beta/beta` gamma streams (`rng.ts:375-392`).
- `poisson` (`rng.ts:305-344`) uses `${stream}/poisson` with an inverse-CDF loop bounded by `MAX_POISSON_MEAN = 700` (`rng.ts:92`, `:315-319`) and a convergence guard (`rng.ts:332-340`).
- `bernoulli` / `choice` use `${stream}/bernoulli` / `${stream}/choice` (`rng.ts:276`, `:294`).

## Dated producers use the address correctly

- Weather: `dailyWeather(seed, day)` is documented pure in `(seed, day)` (`src/farmbench/engine/weather.ts:318-404`); temperature/precip/cloud/wind/humidity each use a distinct phase (`weather.ts:329-331`, `:358`, `:374-378`, `:436`). Persistence for temperature reuses past days explicitly with a `day - offset >= 1` guard (`weather.ts:1372-1395`). `weatherForRunDay` layers a year/regime-dependent multiplier on the same pure base (`weather.ts:1465-1502`).
- Markets: `stepMarketPrices` (`src/farmbench/engine/markets.ts:363-438`) draws the common shock and each crop shock on `rngPhaseCoordinate(yearIndex, 'evening', 'market'|'crop', …)` (`markets.ts:383-391`, `:413-421`) and is idempotent per `(yearIndex, day)` via `lastClose` (`markets.ts:378-380`).
- Events: `rollEvents` (`src/farmbench/engine/events.ts:129-152`) and `createEventSystem` (`events.ts:230-313`) address each event id by `(yearIndex, phase, 'event', definition.id)` (`events.ts:140-146`, `:274-285`). Annual one-shot draws (`theft-day`, `heat-dome-arm`) use `yearIndex` as the day coordinate (`events.ts:190`, `:260`).
- Work windows / market rhythm: `workWindowForDay` folds year+day into the phase coordinate on `weather.ops` (`src/farmbench/engine/work-windows.ts:50-76`); `reportStepBps` uses `markets.report` keyed by report id and day (`src/farmbench/engine/market-rhythm.ts:59-68`).
- Wildlife/pests: `wildlifePressure` uses the `wildlife` stream with `clock.day` and a per-field/species coordinate (`src/farmbench/engine/wildlife.ts:163-181`, `:194-213`); `advancePestPressure` (`src/farmbench/engine/pests.ts:22-51`) is deterministic in its inputs (no direct RNG).

## Conclusion

Draw addressing is stable, injective and isolated. The only addressing defects found are *which seed value* reaches the address at a boundary — the constant/default-seed issues in step 1 (L-3/L-5) and the `manage_work_windows:enable` tool (M-1) — not the framing or the hash itself. No code was changed.
