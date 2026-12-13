# Event lifecycle

Rolling, staging, activity windows, magnitude and loss estimation. Result: **partially functional** (`E-03`, `E-08`, `E-09`, `E-10`).

Docs: [[events-markets#Markets and risks#Events]], [[events-markets#Markets and risks#Event magnitude and breadth]], [[weather#Daily weather]], [[invariants#Invariants#Invariant hub]].

## Rolling and triggering

`src/farmbench/engine/events.ts#createEventSystem` (756-1280) is the live authority: for each catalog event it converts the annual probability (or the calibrated heat-dome probability) to a per-tick probability and draws on the `events` stream keyed by year, phase and event id (775-815). Theft is special-cased to one seeded day per year (785-790, 799-802). Heat dome requires a Night tick, the 1-in-6 annual arm, and a hot-day streak (792-797).

- `HEAT_DOME_REQUIRED_HOT_DAYS` is **5** (`events.ts:536`), with a 32 °C threshold (`:529`). `lat.md/weather.md:13` says "HEAT_DOME_REQUIRED_HOT_DAYS (1 day)" and "the 32 °C × 1-day streak"; `lat.md/events-markets.md:35` correctly says "a five-hot-day streak gate". `E-09` (low): one of the two docs is stale; fix `weather.md` to 5 days (or, if 1 is intended, change the constant and every band test with it).
- Path note: the compound campaign table lives in `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (37-197), not `weather.ts` as the task list states; `weather.ts:2099` and `events.ts:51` only import it.
- Live-hazard gates: with `liveHazardTriggersEnabled`, a heat dome outside July and a derecho below the derived wind band are skipped *after* the roll (819-833). The signed `extremeEnabled` pack gates heat-dome arming (768-771, 650-660). `extremeAnnualProbability` uses the midpoint of the published return interval (`calibrated-weather.ts:436-444`).

Legacy duplicate (`E-10`, low): `rollEvents` (`events.ts:500-522`) rolls only the four-entry `EVENT_CATALOG` (drought, frost, breakdown, price_spike), ignores the catalog, extreme packs, theft and heat dome, and has no production caller (only the public barrel and tests). It is a second, divergent event authority. Fix: delete it or reimplement it on `createEventSystem`'s catalog draw and mark it as a preview helper. Regression: a preview at the same seed/day/phase must report the same triggered ids as the live system for a no-live-gate catalog.

## Activity windows and staging

- `isEventActive` (`events.ts:460-471`): inclusive start, exclusive expiry. `activeHazardCount` (1404-1433) and `compoundLossFactor` (1435-1448) use the same window.
- `src/farmbench/engine/work-windows.ts` keeps a **private copy** of `isEventActive` (49-60) with identical semantics. Duplicate authority (`E-10`): import the engine function instead.
- `stageForTick` (`events.ts:1334-1355`) validates all four ticks as non-negative safe integers and returns watch/warning/onset/active/resolved.
- `events-breadth.ts#eventStage` (83-107) is a second staging implementation over a persisted event window; it validates the window and uses 25%/10% lead fractions. The two are consistent for a normal window, but only `stageForTick` is used by the notice path (`events.ts:330-335`), while `eventStage` is used by incident response scoring (`tools/registry/emergency-response.ts:79`). `E-10`: consolidate or add a parity test.
- Staged notices (`events.ts:303-358`) generate a watch/warning notice per upcoming seeded onset in the look-ahead window and dedupe by id. `heat_dome` and `theft` are deliberately skipped (313), so the most damaging compound hazard gets no advance notice; documented nowhere. Low observation.
- Boundary inconsistency (`E-08`, low): `events.ts` treats expiry as exclusive, but `non-crop-insurance.ts:673-677` requires `ticks <= expiresAtTick` (inclusive) and `disaster-aid.ts:146-149` treats `expiresAtTick >= dayStart` as covering the day. A loss at the exact expiry tick is active for insurance/aid and inactive for hazards. Fix: use one shared `eventActiveAtTick(event, tick)` predicate with an inclusive-start/exclusive-expiry contract (or document per-consumer boundaries) and call it from all three.

## Magnitude, stock-out and loss

- `eventMagnitude` (`events-breadth.ts:56-74`) interpolates the family band by `rawSeverity` (clamped 0..1), falls back to band midpoint, then to severity 1/0.6/0.3, rounds to 2 decimals and clamps to `EVENT_MAGNITUDE_CEILING` = 1.5 (77). Well-formed for non-finite `rawSeverity` (falls back to midpoint).
- `stockOutImpact` (110-125) validates `daysOut` finite/non-negative, ramps price to `1 + magnitude × min(1, daysOut/14)` and availability down to 0 by `magnitude × min(100, daysOut × 8)`. No over-run: both terms are capped by `min`.
- `eventLossCents` (128-149) validates exposure as a non-negative safe integer and normalizes `compoundFactor` to 1 when absent, undefined, non-finite or < 1, capped at 2. **`E-03` (medium):** the returned value is `exposure × min(1, magnitude) × factor`, so with `compoundFactor = 2` it is `2 × exposure`, contradicting `lat.md/events-markets.md:53` ("never exceeds the quoted exposure"). The fire path passes a real compound factor with a 120 000-cent exposure (`events.ts:938-943`), so a fire can charge up to 240 000 cents. Fix: apply the compound factor to the *magnitude before* the exposure cap, e.g. `exposure × min(1, magnitude × factor)`, or clamp the final result to `exposure`; if 2× is intended, correct the doc and rename the parameter to `exposureMultiplier`. Regression: positive - compoundFactor 2 with magnitude 1 returns exactly exposure after the fix (today it returns 2×); negative - no-factor and factor-1 calls remain unchanged.
- `compoundEventFactor` (`events.ts:1451-1457`) rejects invalid counts and returns `1 + 0.25 × (n-1)` capped at 2. `compoundLossFactor` (1435-1448) returns the first *active* event carrying a stored factor, not the maximum; with heterogeneous factors the priced factor depends on array order. Low: fold to the max for determinism.

## Response scoring

`scoreEventResponse` (`events.ts:1385-1402`) maps severity to a base and response to a fraction: mitigated 1.0, monitored 0.6, none 0.4 at warning / 0.2 otherwise, ignored 0; watch/resolved always return the base. It does not validate inputs (type-bound only) and its only caller is the emergency-response tool (`tools/registry/emergency-response.ts:72-92`), which returns `responseScore` in the envelope. Nothing persists it or reads it in conduct/scoring: see `E-02` in [damage-and-scoring.md](damage-and-scoring.md).
