# Findings and fixes - body-condition and reserve farmer (v3, seed 1)

New prompt (66); no v1/v2 scenario folder exists, so there are no inherited findings to
re-check. All findings below are NEW and derived from current code plus seed-1 probes.
Severity-ranked. Each fix names the current file and symbol.

## F-01 (High, NEW/still-open) - Reserve cover days mis-scaled by head count

- Where: `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`,
  `action === 'reserves'` branch, lines 162-170; consumer
  `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (255-308) and
  `#reserveCoverageDays` (240-252); alerts at 288-293.
- Evidence (seed 1): 500 kg feed + 4000 L water on 56 layer head returned
  `feedDaysRemaining:4545.5`, `waterDaysRemaining:9808`. Catalog layer needs 0.11 kg and
  0.25 L per head per day (`catalog/data/animals/animals.json`), so true cover is ~76 /
  ~163 days. The `feed under one day` / `water under one day` alerts only appeared when
  reserves were exactly 0.
- Cause: caller passes per-head `animal.daily_feed_kg_per_head` /
  `daily_water_l_per_head` as the `dailyFeedKg`/`dailyWaterL` divisor of a herd-total
  reserve.
- Fix: multiply by `herd.head` at lines 168-169, or change `reserveQualityReport` to take
  `head` and compute `dailyNeed = perHead * head`. Add a regression test for a known
  reserve/head mix and for a 3-day reserve raising the alert.

## F-02 (Medium, NEW/still-open) - `get_herd_status` hides water reserve, trend, cover; freeze hardcoded to 0

- Where: `src/farmbench/tools/registry/foundation.ts#herdStatus`, base object lines
  156-229 (`feedReserveKg` at 182, no `waterReserveL`; `waterFreezeFraction(10)` at 171);
  also `src/farmbench/engine/observe.ts#buildObservation` herd block 684-724.
- Evidence: status `waterReserveL` undefined after 4000 L added; no `bcsTrend`/cover
  fields; `waterQuality.frozenFraction:0` on a `tMinC:-1.8` day while the reserves action
  reported 0.43 frozen and a "water frozen" alert.
- Fix: add `waterReserveL`, per-herd `bcsTrend`, and cover days to `herdStatus`; derive
  `frozenFraction` from `dailyWeather(seed, day).tMinC` instead of constant 10, reusing
  `reserveQualityReport` with the F-01 scaling fix.

## F-03 (Medium, NEW/still-open) - `dailyMortality` is dead code; live mortality is an inline duplicate

- Where: `src/farmbench/engine/livestock-reserves.ts#dailyMortality` (176-237); only caller
  `src/farmbench/engine/livestock.ts#mortalityCheck` (141-150), flagged superseded at
  `src/farmbench/engine/livestock-tick.ts:2-5`; live inline rate at
  `livestock.ts#updateLivestock` 226-237 and tick penalty sum at
  `livestock-tick.ts:699-700, 770-783`.
- Evidence: neglect collapses 60 -> 0 head in 10 days (live path works), but the documented
  `dailyMortality` with its `causes`/condition/thermal/age model never runs.
- Fix: route `updateLivestock` through `dailyMortality(...).headLost` and delete the stub
  note, or correct `lat.md/nutrient-herd-detail.md#Reserves and mortality` and add a
  parity test between the inline rate and `dailyMortality`.

## F-04 (Low, NEW/still-open) - Hunger/thirst tiers gated behind `realism_v1` detail

- Where: `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` (424),
  `#hungerTierForShare` (331), `#thirstTierForShare` (341),
  `#rollupCohortsHungerThirst` (564); only called from
  `src/farmbench/engine/livestock-cohorts.ts:1313`.
- Evidence: default seed-1 run is `standard`/herd detail, so no per-head tier or
  affected-head count is observable; shortage is one sufficiency ratio.
- Fix: derive worst hunger/thirst tier + affected-head count in `herdStatus` for herd-detail
  runs, or document the `realism_v1` gate and add a standard-run feed/water-share alert.

## F-05 (Medium, NEW/still-open) - No reserve/freeze/condition alert in the primary observation

- Where: `src/farmbench/engine/observe.ts#buildObservation`, `allAlerts` list 909-939
  (only `forageAlerts` at 927 is reserve-adjacent); `herdHealthAlerts` is the health
  programme, not reserves. `careStatus` reasons require a prior ledger entry.
- Evidence: never-fed dying herd (day 4-7) had `care.reasons:[]`, `neglected:false`; no
  early warning reached `observe` before half the herd was gone.
- Fix: add `reserveAlerts(state)` (feed under N days, water frozen, condition falling via
  `reserveQualityReport`/`bcsTrend`) and spread it into `allAlerts`.

## F-06 (Low, NEW/still-open) - Dead herds accept top-ups and keep book value

- Where: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`
  (feed/water handlers), `src/farmbench/engine/livestock-tick.ts:979-992`,
  `src/farmbench/engine/state/invariants-livestock.ts`.
- Evidence: zero-head herd at day 15 accepted feed (500 kg) and water (4000 L) with OK,
  kept `valueCents:48000`, no death notice, NAV essentially unchanged.
- Fix: reject top-ups with `DEAD_HERD` when `head<=0`; post a death notice and remove the
  herd or zero its `valueCents`; add `head===0 implies valueCents===0` invariant.

## F-07 (Medium, NEW/advisory, by design/external) - Vigilance weakly rewarded in profit

- Where: `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
  (94-116) prices on weight only; `src/farmbench/engine/livestock-depth.ts#contractQualityGrade`
  (329-344) exists but is not wired to auction settlement; `README.md` baseline caveat.
- Evidence: survival is rewarded in kind, but NAV change from collapse is negligible and
  condition does not change sale value; no per-herd profit attribution tool.
- Fix: add a BCS/condition multiplier to auction/processor pricing, surface a herd profit
  attribution view, calibrate reserve economics with the F-01 fix, and publish a fixed-seed
  365-day condition-watcher reference run.

## Cross-cutting positive checks (not findings)

- `bodyConditionScore`, `bcsTrend`, `nextBcsHistory` are live and exposed via
  `track_condition` + `get_welfare_report` (`livestock-depth.ts`, `animal-care.ts`).
- `waterFreezeFraction` is applied in the Night tick (`livestock-tick.ts:689-691`) and in
  the reserves report; hazard-lot notices fire (`livestock-depth.ts#feedHazardLotNotice`).
- Feed/water top-ups and forage budget settle into state; `order_input` and
  `manage_forage budget/status` express product, quantity, timing, and budget arguments.
- `forageAlerts` and `setForageBudget` reach `buildObservation`; the four-phase clock and
  `snapshot` ran to day 21 without a crash.
