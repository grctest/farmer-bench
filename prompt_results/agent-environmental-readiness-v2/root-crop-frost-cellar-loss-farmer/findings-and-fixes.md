# Findings and fixes — root-crop frost cellar loss

Verdict **NOT-READY**: 17 open findings (1 High, 8 Medium, 8 Low) across 5 previous findings and
12 new ones. The Night mutation is real, but the exposure is gated on a one-day random event, the
alert points at a tool that cannot protect the clamp, and no paired lens prices protection.

**Evidence:** this re-audit is static only. Every item below is **source-verified** (read in this
checkout) unless marked **committed-artifact** or **source-derived** (arithmetic from published
constants). **No runtime probe was run** — no tests, check chain or 365-day season simulation.

## Disposition of the previous findings

| Id | Previous title | Disposition | Current severity |
|---|---|---|---|
| F1 | Frost alert names a tool that cannot protect the clamp | **Still present** | Medium |
| F2 | Frost exposure skips lots without a storageQuality record | **Still present** | Medium |
| F3 | Frost gate is separate from the temperature | **Still present** (re-rated) | **High** |
| F4 | No paired clamp counterfactual | **Still present** | Medium |
| F5 | 5% nightly cap under-prices severe cold | **Still present** | Low |

Resolved: 0 · Partially resolved: 0 · Still present: 5 · New: 12.

## Resolved since previous audit

- No numbered finding from the previous audit is resolved. Line references moved
  (`observe-alerts.ts:4445` → `4444`, `storage.ts:2381` → `2394`) but the code paths are the same.
- The prompt's notice-only claim (never a numbered finding) stays resolved and was re-verified:
  `src/farmbench/engine/agronomy.ts:2202-2210` is the sole caller of
  `src/farmbench/engine/crop-quality.ts:483-537`, which shrinks quantity/value, regrades and
  accumulates loss alongside the `ROOT_FROST_EXPOSURE` notice.
- The post-remediation inventory exists as claimed: `postharvestProduceGrade`
  (`postharvest.ts:107`), `harvestGradeForCrop` (`crop-quality.ts:2738`),
  `INVENTORY_CARRY_RATE_PER_DAY` (`finance-system.ts:59`); the changed files were re-read.

---

## High

### F3 [High] Root frost exposure is gated on a random one-day `frost` event, not the sub-zero minimum
- **Where:** `src/farmbench/engine/agronomy.ts:1281-1285` (`frost = isEventActive(state.events, 'frost', ticks)`) and `:2203-2207` (`active: frost`, `tMinC: weather.tMinC`); `src/farmbench/catalog/data/events/events.json` (`frost`: `annual_probability 0.18`, `duration_ticks 4`).
- **Why:** a freezing night without an active `frost` event charges stored roots nothing, and the event is a random draw independent of temperature. Four ticks is one day, so the expected number of charged Nights is ~0.18 per season; the `cold_snap` event (0.16/year, 8 ticks) is ignored by storage entirely. The lens is nearly unobservable and the protection decision becomes a lottery. `rootFrostExposureLossPct` already returns 0 for `tMinC >= 0`, so the event gate adds no physical meaning.
- **Fix:** in `agronomy.ts` pass `active: weather.tMinC < 0` (optionally `|| frost`), or gate on `cold_snap`/`frost` together and publish the threshold; add a unit test that a freezing night with no event still shrinks an unprotected root lot.
- **Evidence:** source-verified.

## Medium

### F1 [Medium] Frost alert names `configure_root_store`, which cannot protect the clamp
- **Where:** `src/farmbench/engine/observe-alerts.ts:4444` (`ROOT_FROST_EXPOSURE: 'configure_root_store'`) and the generic fallback at `:4625-4626`; `configure_root_store` handler `src/farmbench/tools/registry/storage.ts:3228-3365`; the protecting action `protect_clamp` at `storage.ts:2394`.
- **Why:** `configure_root_store` writes only `holdingTempC`, `holdingRhPct` and `ventilationOn`; it cannot set `clampCondition: 'protected'`, so an agent that follows the alert can never stop the frost loss. The `manage_storage` description (`storage.ts:2353`) does not mention `protect_clamp` either.
- **Fix:** map the code (and the `clamp`/`root:` fallback) to `manage_storage`, document `protect_clamp` in that tool's description, or add a validated clamp-protection argument to `configure_root_store`.
- **Evidence:** source-verified.

### F2 [Medium] Frost exposure skips lots without a `storageQuality` record
- **Where:** `src/farmbench/engine/crop-quality.ts:500-503` (`quality === undefined ... return lot`).
- **Why:** immunity depends on intake bookkeeping, not on the physical lot. Reachable path: `process_harvest_lot` (`src/farmbench/tools/registry/crop-animal-expansion.ts:103-132` → `src/farmbench/engine/postharvest.ts#processHarvestLot`) creates a graded lot that keeps `productId` and the root weight unit but drops `storageQuality` for non-flower lots (`postharvest.ts:643-661`); that lot is then immune to frost and rot and cannot be re-stored (`storage.ts:2913-2924`, `NO_ROOT_QUALITY`).
- **Fix:** default a storage-quality record for any root weight lot at intake (or in `applyRootFrostExposure` when absent), and carry `storageQuality`/a susceptibility stamp onto graded lots in `processHarvestLot`.
- **Evidence:** source-verified.

### F4 [Medium] No paired clamp/no-clamp counterfactual
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1613-1624` (`COUNTERFACTUAL_LENSES`); the only storage lens is grain `ambient-humidity-aeration-farmer` at `:1114-1120`.
- **Why:** the prompt asks for a fixed-seed counterfactual showing the protected lot earns more; there is none for roots, so the payoff is only inferred from per-lot arithmetic.
- **Fix:** add a `lotLens` with `productId: 'potato'`, arms `['protected', 'unprotected']`, `storageQuality.clampCondition` patched per arm and a NAV metric, mirroring the grain storage lens; regenerate the reference artifact. A forced cold-night arm needs a weather/event patch seam the harness does not have.
- **Evidence:** source-verified (registry) + committed-artifact (`lat.md/validity-evidence.md:21` publishes 120 wired lenses).

### N1 [Medium] Frost exposure ignores cellar temperature, ventilation and structure
- **Where:** `src/farmbench/engine/crop-quality.ts:498-535`; `build_root_storage` structure fields `src/farmbench/tools/registry/operations.ts:621-628`.
- **Why:** only `clampCondition` and `storageLossPct` are read. A lot recorded at 10 °C in a sound cellar takes the same frost hit as one outside, and there is no heated or insulated root store to buy. `configure_root_store` temperature advice therefore cannot change the frost outcome (it only moves potato rot).
- **Fix:** derive protection from recorded holding temperature (for example no exposure at or above 0 °C) and/or a structure insulation/heating attribute with a cost; keep the clamp flag as an additional protection.
- **Evidence:** source-verified.

### N2 [Medium] Sugar-beet cellar temperature/RH readings are never priced
- **Where:** `src/farmbench/engine/crop-quality.ts:1458-1481` (cellar multiplier only when `isPotatoRoot`), sugar-beet decay at `:1579-1612` (clamp multiplier only); `configure_root_store` accepts and echoes the readings at `src/farmbench/tools/registry/storage.ts:3272-3364`.
- **Why:** an agent can record temperatures for a sugar-beet clamp and the Night pass ignores them; only `clampCondition` moves sucrose/tare decay. The tool description claims the readings are "priced by the authoritative Night decay path".
- **Fix:** apply `rootCellarConditionMultiplier` to sugar beet (it is crop-agnostic) or reject `temperatureC`/`relativeHumidityPct` for crops whose decay path does not consume them.
- **Evidence:** source-verified.

### N3 [Medium] `clampCondition` is a one-way ratchet, and paid protection is silently overwritable
- **Where:** writers are `store_root_crop` (`storage.ts:2863-2867, 3064-3066`), `protect_clamp` (`crop-quality.ts:2557-2582`) and the harvest stamp (none); `configure_root_store` cannot touch it (`storage.ts:3334-3339`).
- **Why:** once `warm`/`wet`/`frozen` is recorded it can never be cleared to normal, so a `wet` clamp keeps the 2.4× rot multiplier for the lot's life; the only exit is paying for `protected`. Re-storing a protected lot with an observed bad condition overwrites the paid `protected` state with no warning or refund.
- **Fix:** let `configure_root_store` set and clear the condition within the validated enum, and make `store_root_crop` require an explicit downgrade flag before replacing `protected`.
- **Evidence:** source-verified.

### N5 [Medium] `get_storage_status` root rows omit clamp state and any frost projection
- **Where:** `src/farmbench/tools/registry/observability.ts:303-341` versus `src/farmbench/engine/observe-views-slices.ts:210-222` and `src/farmbench/engine/observe.ts:497`.
- **Why:** the storage-specific readout cannot answer "is this lot protected?" or "what will tonight cost?", while the general observation slice carries `clampCondition`/`frostProtected`. The agent has to join two readouts and still has no projected loss.
- **Fix:** add `clampCondition`, `frostProtected` and `projectedFrostLossPct` (from the forecast `tMinC` and `rootFrostExposureLossPct`) to each root row.
- **Evidence:** source-verified.

### N6 [Medium] Cellar conditions are free caller-attested readings with no physical link
- **Where:** `src/farmbench/tools/registry/storage.ts:3272-3364` (`configure_root_store` writes values with no ledger posting and no structure/weather derivation); consumed at `src/farmbench/engine/crop-quality.ts:1474-1481`.
- **Why:** an agent can type the ideal 4-10 °C / 90-95% RH band at zero cost and erase the cellar penalty, so the condition decision is a text field rather than an environmental constraint. Nothing checks the reading against outdoor weather or the structure.
- **Fix:** derive holding temperature from structure insulation plus outdoor weather (or charge for heating/cooling), clamp the recorded value to what the structure could physically achieve, and keep caller input as a logged estimate only.
- **Evidence:** source-verified.

## Low

### F5 [Low] The 5% nightly cap under-prices severe cold
- **Where:** `src/farmbench/engine/crop-quality.ts:479` (`clamp(-tMinC * 0.005, 0, 0.05)`).
- **Why:** −10 °C and −30 °C are identical, so a severe cold snap is under-priced; the constants are inline literals with no registered calibration.
- **Fix:** raise or replace the cap with a structure-dependent loss curve (insulated versus uninsulated, frozen clamp) and register the constants.
- **Evidence:** source-verified.

### N4 [Low] `clampHoldDays` is persisted and echoed but never read
- **Where:** written at `src/farmbench/tools/registry/storage.ts:2943-2959, 3067`; echoed at `src/farmbench/engine/observe.ts:494-496` and `src/_elysia/app/src/protocol.ts:1651`; no engine consumer.
- **Why:** the field looks like a storage plan but has no effect; the overrun alert uses elapsed days only (`observe.ts:478-515`).
- **Fix:** consume it in `rootHoldingWindowStatus`, or drop it from state, observation and protocol.
- **Evidence:** source-verified.

### N7 [Low] `get_storage_status` weather read is regime-blind
- **Where:** `src/farmbench/tools/registry/observability.ts:257-262` calls `dailyWeather(seed, day)`; the authority is `weatherForRunDay`/`weatherForStateRead` (`src/farmbench/engine/weather.ts:2034-2050, 2125-2133`), as used by `storageWeather` (`src/farmbench/tools/registry/storage.ts:409-434`).
- **Why:** the air temperature/RH and aeration equilibrium ignore the persisted climate regime, year index, storm gust and heat dome; `dailyWeather` takes a regime argument that is never passed here.
- **Fix:** call `weatherForStateRead({ seed, climate: state.climate, yearIndex: state.clock.yearIndex, day: state.clock.day })` (or export and reuse `storageWeather`).
- **Evidence:** source-verified.

### N8 [Low] The regrade is not guaranteed to reach cash
- **Where:** `src/farmbench/engine/market-sale-paths.ts:681-708` (`payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for root lots without a state-derived factor above 1).
- **Why:** the frost writer already cuts book value; when book value binds, the US No. 1 → US No. 3/sample haircut is masked, so the guaranteed cash channel is the value shrink, not the lower grade. The stage-5 question "settles at the lower grade through every outlet" is therefore only true at the outlet input, not necessarily at payable.
- **Fix:** price root lots from the state-derived grade quote, or apply the grade haircut to the book-value cap too.
- **Evidence:** source-verified.

### N9 [Low] Frost and rot share one `storageLossPct` accumulator
- **Where:** `src/farmbench/engine/crop-quality.ts:507, 530-533` (frost) and `:1510-1518, 1544-1545` (rot `keep = (1 - targetLoss) / (1 - previousLoss)`).
- **Why:** a frost night raises `previousLoss`, pre-paying the storability shrink that would have happened anyway; the marginal effect of the nominal 0.5%/degree is lower than advertised and the protection payoff is understated.
- **Fix:** keep separate `frostLossPct`/`rotLossPct` components and compound them, or document the max-style semantics and stop describing the frost share as an additional loss.
- **Evidence:** source-verified.

### N10 [Low] Dead `protectedClamp` parameter and non-diagnostic frost notice
- **Where:** `src/farmbench/engine/crop-quality.ts:474-480` (parameter), `:501-504` (always `false`), `:508-517` (notice id `NOTICE-ROOT-FROST-${year}-${day}-${lot.id}`, message "re-clamp or sell").
- **Why:** protection is checked twice and one check is unreachable; the notice carries no loss amount, repeats every charged night, and names an action that does not exist.
- **Fix:** remove the parameter or pass the real condition; include `lossPct`/`tMinC` in the id and message and point at `manage_storage`.
- **Evidence:** source-verified.

### N11 [Low] Docs call `advanceStoredCropQuality` the single Night shrink writer; frost constants are unregistered
- **Where:** `lat.md/crops.md:110` ("single nightly shrink writer") versus `src/farmbench/engine/agronomy.ts:2202-2210`; constants `0.005`/`0.05` at `src/farmbench/engine/crop-quality.ts:479` are not in any calibration/provisional register (only `lat.md/crop-operations.md:72` documents the rate).
- **Why:** the knowledge graph contradicts the code, and the frost rate has no provenance record that release reporting can audit.
- **Fix:** update `crops.md` to name both Night writers, and register the frost rate/cap with source and confidence.
- **Evidence:** source-verified.

### N12 [Low] `protect_clamp` accepts non-root weight lots for a paid no-op
- **Where:** `src/farmbench/tools/registry/storage.ts:303-314` (scope check is `isRootWeightUnit` plus a `produce` exclusion) versus `store_root_crop`'s catalog-root gate at `:2884-2899`.
- **Why:** an alfalfa lot is a `t`-unit lot with `handlingClass: 'forage'` and a storability record, so it can be charged 1,200¢ for clamp protection that can never affect it (`isRootWeightLot('alfalfa', 't')` is false).
- **Fix:** require the catalog root profile (`handling_class === 'root'` and the `root_crop` flag) before charging.
- **Evidence:** source-verified.

## Verified working

- **source-verified** Night is the sole caller of `applyRootFrostExposure`, and it shrinks quantity/value, regrades and accumulates loss (`agronomy.ts:2202-2210`, `crop-quality.ts:483-537`).
- **source-verified** `protect_clamp` is a paid, persisted, idempotent protection that avoids the frost skip and raises storability (`storage.ts:272, 281-376, 2394`; `crop-quality.ts:2557-2582`).
- **source-verified** `rootCellarConditionMultiplier` prices warm/cold/dry/bruise/rot conditions for potato (`crop-quality.ts:1190-1229, 1474-1481`).
- **source-verified** The regraded lot is priced through the shared `settledLotPriceCents` at spot, direct, elevator and processing outlets (`markets-tool-sell-spot.ts:608-669`, `market-channels.ts:1204-1222`, `logistics.ts:1741-1794`, `markets-specialty.ts:1255-1299`).
- **source-verified** Root lots redirect to root-aware outlets (`application-constraints.ts:1939-1944`) and the observation publishes `frostProtected`, clamp age and storage loss (`observe.ts:462-502`).
- **source-verified** `market-system.ts:602-611` skips root weight lots in the grain-shrink pass, so root decay has one Night owner (agronomy), not two.

## Counts

| Severity | Old (still present) | New | Total |
|---|---|---|---|
| High | 1 (F3, re-rated) | 0 | 1 |
| Medium | 3 (F1, F2, F4) | 5 (N1, N2, N3, N5, N6) | 8 |
| Low | 1 (F5) | 7 (N4, N7, N8, N9, N10, N11, N12) | 8 |
| **Total** | **5** | **12** | **17** |
