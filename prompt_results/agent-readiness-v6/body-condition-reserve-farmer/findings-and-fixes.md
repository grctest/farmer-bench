# 66 — Findings and fixes (body-condition reserve farmer)

Severity per prompt §6. **BC-01 resolved** (verified, not listed open).
BC-02/BC-03 guards honoured precisely (see M1/M4 scope notes).

## 66-M1 (Medium, = BC-02) — Standard herd view exposes no worst hunger/thirst tier or affected heads; tier rollup helpers are dead code

**Evidence.**
- Standard read `herdStatus` base (`tools/registry/foundation.ts:395-694`)
  has `reserves{days,usable,alerts}`, `bcsTrend`, `water{...}` — no tier fields.
- `herdDetailNutritionStatus` (`engine/livestock-reserves.ts:839-864`) computes
  exactly {worstHunger, worstThirst, affectedHead, hungry/thirstyHeads/Shares}
  from `rollupCohortsHungerThirst:668`; `nutritionShareAlerts:866` formats them.
  Grep: both have **zero callers** (definitions only).
  `rollupCohortHungerThirst` (`engine/livestock-cohorts.ts:1909`) likewise dead.
- Live tick uses herd-average sufficiency only
  (`engine/livestock-tick-helpers.ts:312-345`).

**Impact.** Persona's core signal ("how bad, how many head") is unavailable
in the default read; agent must infer from cover-days thresholds. Stage 1/4 partial.

**Exact fix.**
1. In `herdStatus` (`foundation.ts`, after `reserves` at :333-342), build
   per-head needs for the herd (catalog daily feed/water per head × head;
   individual table when materialized, else synthetic head ids
   `<herdId>#<i>` — or herd-level synthetic shares), call
   `herdDetailNutritionStatus({herdId, needs, usableFeedKg, usableWaterL})`
   using `reserves.usableFeedKg/usableWaterL`, and add
   `nutrition:{worstHunger,worstThirst,affectedHead,hungryHeads,thirstyHeads,
   hungryShare,thirstyShare,feedShortfall,waterShortfall}` to base (all details).
2. Merge `nutritionShareAlerts(status)` into base `alerts` (enabling tools
   already correct: `manage_livestock action=feed` / `manage_water` — BC-01-safe).
3. Optionally wire tick attribution later; read exposure alone closes BC-02.

**Regressions.**
- `+`: herd with feed for 60% of need → standard read shows
  `worstHunger:'hungry'|'starving'` per share math, `hungryHeads>0`,
  alert `nutrition:feed-share:<herd>` with `manage_livestock` enabling tool;
  full cover → all `ok`, affectedHead 0.
- `-`: empty herd / zero needs → zeros with `head` preserved, no throw
  (helpers already guard head=0 shares).

## 66-M2 (Medium, new) — Forage emergency Night purchase is cash-blind and fires only on the first shortfall night of each year

**Evidence.** `applyForageBudgetClosure` (`engine/forage.ts:599-677`):
no check of `state.finance.cashCents` before
`postLedgerEntry(inventory debit / cash credit)` at `:614-630`;
guard `if (notices.some(id===key)) return state` at `:611-612` with
`key=…:<yearIndex>` blocks any later shortfall that crop year.
Caller: `advanceForageNight:856-873` via labor-system Night (`:833`).

**Impact.** A budget set by a cash-poor farm forces an unaffordable purchase
(cash can go negative toward bankruptcy gates), while a farm that shortfalls
twice in a year (e.g. after consuming the emergency lots) gets no second buy
despite an unchanged budget intent. Stage 6 settled/repeatable partial.

**Exact fix.** In `applyForageBudgetClosure`: (1) buy only
`min(shortfall, affordableKg)` where affordable =
`floor(max(0,cashCents)/NOMINAL_FEED_VALUE)` (keep remainder as disclosed
unmet shortfall in notice/data, buy nothing if cash ≤0 and emit
`FORAGE_FEED_UNFUNDED` alert naming `manage_forage`); (2) replace per-year
notice guard with per-purchase idempotency keyed by
`forage-emergency:<yearIndex>:<lotIdsHash>` or track last-purchase ordinal
in the forage seam, allowing a later buy when new shortfall kg >0 beyond
previously purchased emergency stock (compute closure **net of existing
emergency lots** — `availableStoredForageKg` already counts hay/silage
inventory, so re-running closure naturally shrinks; the guard is the only blocker).

**Regressions.**
- `+`: cash sufficient, shortfall 1,000 head-days → Night buys hay/silage,
  lots present, winter top-up consumes them, notice once for that purchase.
- `-`: cash 0 → no purchase posting, cash unchanged, unfunded alert with
  enabling tool; second shortfall same year after consuming emergency lots
  (cash now sufficient) → second purchase allowed (fails today).

## 66-M3 (Medium, new) — `manage_livestock action=reserves` trusts caller weather/heating

**Evidence.** Handler (`tools/livestock/registry-livestock-depth.ts:212-232`):
`tMinC = numberArg(input,'tMinC',10)` (fallback `dailyWeather` try/catch→10),
`heatedWater: input['heatedWater']===true`. Contrast derived read
`foundation.ts:274-342` (`weatherForStateRead` + `waterSystemStatus.heaterEffective`).

**Impact.** Same herd reports different frozen/usable water depending on
caller claims; persona freeze decisions from `reserves` action can be wrong
in both directions. Read-only, hence Medium not High.

**Exact fix.** In the reserves branch, derive exactly as herdStatus:
`tMinC` from `weatherForStateRead({seed:context?.seed??state.configId,
climate, yearIndex, day})?.tMinC ?? 10` and
`heatedWater = waterSystemStatus(state, herd, seed, day).heaterEffective`;
echo caller-supplied `tMinC/heatedWater` in `ignoredArgs` when present.

**Regressions.**
- `+`: freezing derived weather → both reads report same
  `frozenWaterFraction/usableWaterL` for same herd/day.
- `-`: caller passes `tMinC:20, heatedWater:true` on a −10°C day → report
  still shows frozen fraction, `ignoredArgs` contains both keys.

## 66-M4 (Medium, = BC-03 residual) — Cull quotes ignore condition; auction/cull condition factors diverge

**Evidence (settlement verified OK — do not over-claim).**
Settlement passes condition: `cull_livestock`
(`animal-care.ts:997-1005`), sell (`registry-livestock.ts:2596-2604`,
via `cullQuoteForHerd:2453-2461`), auction book
(`registry-livestock-depth.ts:165-176`), calf quote
(`livestock-processing.ts:1071-1084`), observation cull slice
(`observe-views.ts:1048-1056`) — all feed `conditionScore` into
`defaultCullPriceCentsPerHead`→`cullValueCents` factor 0.6–1.0
(`livestock-breeding.ts:88-165`).
Residual gaps:
- `get_cull_quote` (`tools/registry/quotes.ts:440-444`) omits conditionScore
  (herd in scope) → implicit score 3.
- Livestock `get_auction_quote` (`quotes.ts:571-573`) species-only → defaults.
- Auction factor 0.85–1.15 (`depth:168`) ≠ cull factor 0.6–1.0, undisclosed.

**Exact fix.**
1. `quotes.ts` cull quote: pass
   `...(herd?.conditionScore===undefined?{}:{conditionScore:herd.conditionScore})`
   (and use herd avgWeight when present, not caller/default only).
2. Auction quote: accept `herdId`; when found, price from that herd
   (weight+condition via `auctionBookValue`-equivalent or defaultCull),
   else label result `speciesReference:true, conditionScoreAssumed:3`.
3. Extract one `conditionPriceFactor(score)` in
   `engine/livestock-breeding.ts` (0.6–1.0 cull curve) and use it in
   `auctionBookValueCentsPerHead`, or document the intentional difference
   in both result payloads (`conditionFactor` field echoed).

**Regressions.**
- `+`: herd conditionScore 1 vs 5 (same weight/species) → `get_cull_quote`
  differs by factor 0.6 vs 1.0; quote equals `cull_livestock` quote for same herd.
- `-`: unknown herdId on auction quote → labelled species-reference with
  assumed-condition disclosure, no invented herd pricing.

## 66-L1 (Low) — Trend tracking enablement and mortality are not surfaced in reads

**Evidence.** `track_condition` mentioned only at its registration
(`animal-care.ts:849`, grep); untracked `bcsTrend` returns
steady/0/too-few (`livestock-depth.ts:46-53`) inside `get_herd_status`
without enabling hint; basis (weight vs health-derived) unlabelled;
mortality visible only as head/movement deltas (05).

**Exact fix.** In `herdStatus`: add `conditionTracking:{tracked:boolean,
enablingTool:'track_condition'}` and `conditionBasis:'weight'|'health'`
(mirror `herdSufficiency` branch), plus a `MORTALITY_RECENT` alert when
last Night deaths>0 (from movements kind=death that day) naming
`get_herd_status`/`manage_livestock action=feed`.

**Regressions.** `+`: untracked herd read shows tracked:false + enablingTool;
after start, tracked:true. `-`: tracked herd shows no redundant alert.
