# Stage 1 — Orientation

An apiary-only agent must first see colony strength, bloom timing, treatment constraints and buyer standing. This stage checks what the observation and read tools actually expose in the current build.

## Intended behavior (lat.md)

- `lat.md/livestock.md#Apiary` says site quality, bloom nectar and saleable honey are graded by `assessHiveSiting`, `bloomBonusForField`, `harvestCapacity` and `buyerStanding`, with calibrated bloom/Varroa/winter data in `CALIBRATED_APIARY` (`src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`, `#CALIBRATED_APIARY`).
- `lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-domains.md#Result codes` promise compact agent views with alerts and opportunities; `lat.md/enterprise-economics.md#Apiary quality` describes honey grade, extraction labour, forage and buyer channels as prices the agent can read.
- `lat.md/tool-plumbing.md#Bees and apiary` registers `get_bee_treatment_guard` through `beesToolEntries`; `get_apiary_quality` is a foundation tool (`src/farmbench/tools/registry/foundation.ts:87`, handler `:214-248`).

## What works now

- **`manage_bees inspect`** is reachable and returns the whole `state.apiary` array — `queueStatus`, colony health/population/honey/mite, syrup reserve, feed ETA, placement, grade and standing (`src/farmbench/tools/livestock/registry-livestock-bees.ts:35-37`). It is the only complete colony read.
- **`get_apiary_quality`** is registered, phase `*`, and now **honours `colonyId`** (`foundation.ts:214-217` — the v1 filter gap is FIXED). It returns grade, moisture, floral purity, buyer standing, extraction labour and chain-audit rows per colony (`foundation.ts:218-247`).
- **`get_bee_treatment_guard`** is registered once and answers `forcedTreatmentCondemnsLot(supersOn)` (`src/farmbench/tools/livestock/bees.ts:7-22`). Seed-1 probe: `{supersOn:true}` returned `{condemns:true}`.
- **`get_profit_levers`** exposes a `bees` lever (`id: 'bees'`, `tool: 'manage_bees'`, `requires: 'an apiary'`) gated on `state.apiary.length > 0` (`src/farmbench/engine/profit-opportunities.ts:95-99,171-172`). Verified in a seed-1 probe after establishing a colony.
- Feed ETA is now recomputed every engine tick from stores (`src/farmbench/engine/bees.ts:713-721`) and returned by `manage_bees feed` (`registry-livestock-bees-actions.ts:315-344`), so the readout is live, not just a feed-time snapshot.
- Weather/forecast reads are available (`lat.md/weather.md#Daily weather`) and `manage_bees forage` returns a seeded `forageIndex` plus geography factor (`registry-livestock-bees-actions.ts:1192-1239`).

## What is broken or missing now

1. **Still no apiary slice or apiary alerts in observations (HF-5).** `Observation` (`src/farmbench/engine/observe.ts:416-470`) has no `apiary` field, and the alert list (`:634-708`) imports no `apiaryAlerts` — no such function exists in `src/`. A seed-1 probe with one established, placed colony returned observation keys `…fields,herds,readiness,workOrders,alerts,deadlines,activity,rumours` and `alerts=[]`. The agent must spend scarce per-phase rounds on `inspect`/`get_apiary_quality` to learn queenlessness, high mites, low feed ETA, withdrawal, unsold honey or a suspended buyer.
2. **The bees lever is truncated out of `get_observation` (NEW, HF-14).** Observation projects `visibleProfitOpportunities(state).slice(0, 4)` (`observe.ts:28-29,841-842`). With seed 1 the four slots are `crop`, `value_added_line`, `direct_sale`, `perennial`; `bees` sits 14th in `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:95-99`) and is never shown even when colonies exist. `get_profit_levers` still lists it, so the two surfaces disagree.
3. **The documented bloom calendar is not exposed (HF-4).** `APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts:240`) is re-exported by `bees.ts:3-8` with no consumer or read tool. The only bloom-like read is `manage_bees forage`, which uses today's weather and a caller-supplied `blooming` flag (`registry-livestock-bees-actions.ts:1224-1233`), not the season calendar.
4. **`get_apiary_quality` still omits colony condition (HF-11).** Its row has grade/moisture/purity/standing/extraction/audit only (`foundation.ts:238-246`) — no healthPct, population, honeyKg, miteLevel or `beeFeedTicksRemaining`.
5. **`manage_bees inspect` ignores `colonyId` (HF-11).** The handler returns `state.apiary` unfiltered (`registry-livestock-bees.ts:35-37`); a seed-1 probe with three colony ids returned the same full array each time.
6. **No persisted buyer standing before first harvest.** `get_apiary_quality` derives a default from `0/0` contracts (`foundation.ts:227-237`); standing is persisted only by harvest (`registry-apiary-harvest.ts:168-197`) or the self-report tool.

## Exact fixes

- Add `apiaryAlerts(state)` to `src/farmbench/engine/bees.ts` (queenless colonies, `miteLevel > 0.5`, low `beeFeedTicksRemaining`, honey ready, active `honeyWithdrawalUntilTick`, `buyerStanding.band === 'suspended'`, bloom window) and spread it into the `alerts` array in `observe.ts:679-708`. Add an `apiary` slice to `Observation` sourced from `state.apiary`.
- Make opportunity selection apiary-aware: either prioritise `bees` when `state.apiary.length > 0` or raise `MAX_OBSERVED_OPPORTUNITIES` (`observe.ts:29`); add a regression test asserting the `bees` lever appears for a honey-only farm.
- Add health/population/honeyKg/mite/feed-ETA fields to `apiaryQuality()` in `foundation.ts:214-248`, and filter `inspect` by `colonyId` in `registry-livestock-bees.ts:35-37`.
- Expose `APIARY_BLOOM_CALENDAR` through a read tool or remove the "calibrated values are live" claim from `lat.md/livestock.md#Apiary`.
