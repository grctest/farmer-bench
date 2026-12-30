# Stage 03 — Ration and nutrition: good and bad

## Scope

The ration walks broiler-starter → broiler-grower → broiler-finisher at 0.11 kg feed and 0.22 L water per head per day. Verify `SPECIES_RATIONS` lists each phase for `broiler`, `evaluateRation` scores the correct phase feed as adequate, the authoritative phase boundary (`BROILER_PHASES` 21/42) vs the planning document's 0–14/14–28/28–63, that an abrupt ration switch costs gain over 7 days via `rationSwitchPenalty`, and that a wrong-phase ration, switch shock or water restriction raises cost/penalty rather than being free.

**Stage verdict: partially functional (source-verified).** Phased feeding is live and phase-correct; the switch penalty is health-only, not gain (**F-07**), and the planning prose drift remains (**F-04**).

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Broiler ration exists with three phase SKUs | `manage_livestock action=feed {components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays, moldRisk}` | `feedHandler` (`LIVESTOCK_ACTION_HANDLERS.feed`) | `herd.feedLot.components` | `get_herd_status` (`feedLot`), `get_livestock_guide` | feed lot debited at draw | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | source-verified |
| Phase boundary is starter ≤21, grower ≤42, finisher ≥43 | n/a | `broilerPhaseForAge` | `BROILER_PHASES` | `get_livestock_guide` | n/a | `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES`, `#broilerPhaseForAge`, `#broilerPhaseReadout` | source-verified |
| Correct phase scores complete | `evaluateRation('broiler', ['broiler-starter'], 10)` | `evaluateRation` (called by `herdDiscipline`) | `complete: true`, `outputMultiplier: 1` | `HUSBANDRY_DISCIPLINE` only when wrong | n/a | `src/farmbench/engine/livestock-ration.ts#evaluateRation` | source-verified |
| Wrong phase is penalized | tick | `herdDiscipline` | `gainMultiplier *= 0.6`, notice `broiler phase missed` | `HUSBANDRY_DISCIPLINE` notice | via reduced gain | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` | source-verified |
| Substitutes only | tick | `evaluateRation` | `outputMultiplier 0.7` (substitute) or `0.45` (missing) | `incomplete broiler ration` note | via reduced gain | `evaluateRation` | source-verified |
| Feed need 0.11 kg/head/day, water 0.22 L/head/day | `manage_livestock action=feed`/`water` | `advanceHerdForTick` (`feedNeedKg = head*daily_feed/4`) | `feedReserveKg` draw; `waterReserveL` draw | `reserveQualityReport` alerts | cash via feed purchase | `src/farmbench/engine/livestock-tick.ts` line 404, `catalog/data/animals/animals.json` | source-verified |
| Abrupt switch stamps acidosis clock | `manage_livestock action=feed` | `feedHandler` (`transitionDays < 7`) | `feedLot.lastRationChangeYearIndex/Day` | `HUSBANDRY_DISCIPLINE` `abrupt ration switch still settling` | n/a | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, `registry-livestock.ts` | source-verified |
| Water restriction lowers output | tick | `herdSufficiency`/`waterAvailabilityForHerd` | `waterSufficiency` feeds gain & mortality | `waterAvailability` alert | n/a | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`, `#waterAvailabilityForHerd` | source-verified |
| Feed is real inventory, not a label | `buy_inputs`, `manage_livestock action=feed` | `buyInputs` / `feedHandler` | `state.inventory` lot decreased; `feedReserveValueCents` | `get_inventory` | ledger debit | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `registry-livestock.ts` | source-verified |

## Trace

- **Exposed:** `manage_livestock action=feed` publishes `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`. `manage_livestock action=water` refills the drinker.
- **Reachable:** feed must exist as inventory (bought via `buy_inputs` from the catalog); the handler validates the lot and the component set. `evaluateRation` uses `herd.daysSinceBirth` (persisted age) so no caller phase argument is required.
- **Executed:** `feedHandler` records the persisted component list and (when abrupt) the ration-change day; `herdDiscipline` runs on every tick and applies `evaluateRation` + the phase check + `rationSwitchPenalty` + water/feed sufficiency.
- **Effective:** correct phase = `outputMultiplier 1`; wrong phase = `gainMultiplier * 0.6`; substitute-only = *0.7; missing = *0.45; heat and water sufficiency multiply the gain path (`effectiveDiscipline.gainMultiplier`).
- **Observable and recoverable:** `get_herd_status` exposes `feedLot.components`/`rationId`; the `broiler phase missed` notice names the fed and expected phase; `feed` returns `ignoredFeedArgs` for caller price marks.
- **Settled and durable:** the component list, change stamp and reserve survive ticks and the year boundary; feed draw is integer-cent ledger posting on purchase.
- **Repeatable:** the ration phase boundary is derived from age every tick, so a day rollover naturally expects the next SKU without re-registering.

## Findings

- **F-04 (Medium, docs drift):** `plans/05-livestock.md:243` still states "starter days 0–14, grower 14–28, finisher 28–63" while the shipped engine (`BROILER_PHASES`) and the feed catalog notes agree on 0–21/22–42/43+. The engine boundary is authoritative; the plan is stale. Fix the plan text (not part of this audit's source changes).
- **F-07 (Low):** `rationSwitchPenalty` returns only `healthPenaltyPerDay: 0.6`; `herdDiscipline` adds it to `healthPenalty`, not to `gainMultiplier`. An abrupt switch therefore costs 4.2 health points over 7 days but no direct gain, so a healthy batch (100 -> 95.8) keeps grade A and the claimed "costs gain" is only indirect.

## Regression scenarios

- **Positive:** day-15 flock fed `['broiler-starter']` -> `evaluateRation` complete, `gainMultiplier` unchanged; day-30 flock fed `['broiler-grower']` -> complete; day-50 fed `['broiler-finisher']` -> complete.
- **Negative:** day-30 flock fed `['broiler-starter']` only -> `evaluateRation` missing `broiler-grower`, `outputMultiplier 0.7/0.45` and the phase-missed `0.6` multiplier both apply; changing from starter to finisher with `transitionDays: 0` stamps `lastRationChange*` and raises the switch notice for 7 days; `transitionDays: 7` raises no notice.
