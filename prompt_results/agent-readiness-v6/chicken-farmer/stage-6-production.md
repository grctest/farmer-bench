# Stage 6 — Production

Question: does the live tick consume persisted poultry state, with correct
timing, multipliers, and actionable alerts?

## Stage verdict

**Partially functional (source-verified)** — the tick reads and applies the
persisted state, and the horizon fits; but the production multipliers make the
registered seam strictly worse than the unregistered one (F-01) and molt gives
no reset (F-02).

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | n/a (engine) — consumed by `runLivestockTick` registered in `createLivestockSystem` | `systems.ts:258` |
| Reachable | yes — the tick runs on every phase for every herd | `systems.ts` |
| Executed | yes — `layerProductionFactor(herd, clock)` is called inside `herdSufficiency` (`livestock-tick-helpers.ts:365`) | |
| Effective | yes — persisted `poultryCycle.batches` changes `productUnits` and `herd.productUnits` | `livestock-tick-helpers.ts:562-575` |
| Observable & recoverable | yes — `poultryAlerts` + `poultryNextActions` | `poultry.ts:934,1040` |
| Settled & durable | yes — accrual is added to the persisted `productUnits` bucket, collected by `collect` | `collectLivestock` |
| Repeatable & economical | no — multiplier ceiling is the unregistered baseline; see F-01 | stage 8 |

## Production formulas (source-verified)

`src/farmbench/engine/poultry.ts`:

| Factor | Formula |
|---|---|
| `lightFactor` | `clamp((photoperiodHours - 10) / 4, 0, 1)` — 14 h or more is 1.0, 8 h is 0 |
| `layerAgeFactor` | age < 126 → 0; 126..276 (mature 0..150) → `min(1, 0.85 + mature/1000)`; > 276 → `max(0.6, 1 - (mature-150)/900)` |
| `shellFactor` | `shellQualityPct / 100` (100 at register; 96 after `placeChicks`; ± via molt) |
| `layerLayMultiplier` | `min(1, lightFactor × shellFactor × layerAgeFactor)` — returns 1 if clock/placement absent |
| `layerProductionFactor(herd, clock)` | `{layingHead: min(herd.head, Σ laying birdCount), multiplier: weighted avg of batch multipliers, 0.15 when a batch is molting}` |

Accrual per tick (`livestock-tick-helpers.ts:562-575`, 4 ticks/day):

| Herd | Formula |
|---|---|
| Registered layer | `(0.85 × yieldMultiplier × 0.9(wildlife) × min(1, layingHead/headAfterFox) × layerCycle.multiplier) / 4` |
| Unregistered layer (no `poultryCycle`) | `(0.85 × yieldMultiplier × 0.9(wildlife)) / 4` |

`yieldMultiplier` composes discipline, heat (`heatIntakeFactor(tMaxC)` for an
unmanaged layer), parasite intake, and thermal factors
(`livestock-tick.ts:916-943`).

## Timing and horizon fit

| Stage | Duration | Fits a 365-day horizon? |
|---|---|---|
| Incubation `INCUBATION_DAYS` | 21 days | yes |
| Pullet rearing `PULLET_REARING_DAYS` | 126 days | yes (placement → first egg 126 d; a `set_eggs` in year 0 day 100 lays in year 0 day 247) |
| Broiler grow-out `BROILER_GROWOUT_DAYS` | 63 days | yes (a 63-day cycle fits; two broiler cycles / yr possible) |
| Molt recovery `MOLT_RECOVERY_DAYS` | 45 days at 15% + +4 shell | yes but net-negative (F-02) |
| Broiler market gate `BROILER_MIN_MARKET_DAYS` | 49 days plus 90% of 3.5 kg | actually reached ≈ day 52 (0.04 + 0.06×52 = 3.16 kg) |

The seeded layer batch is backdated by 126 days at registration, so a
registered flock is at point of lay immediately (`ageOffsetDays` clamps the
year-start case).

## Mortality, reserves and housing pressure

- `dailyMortality` (`livestock-reserves.ts:194`, live caller
  `livestock-tick-helpers.ts:444`): base 0.0002/day plus deficiency, neonatal,
  thermal, hazard, overstock; a 60-layer flock loses ≈4 birds/yr at baseline.
- `reserveCoverageDays` (`livestock-reserves.ts:272`) returns `Infinity` when
  the need is zero, rounded to `UNBOUNDED_DAYS_SENTINEL = 999` in reports;
  live callers: `reserveQualityReport` and `get_herd_status` cover days.
- `checkHousingCapacity` (`housing.ts`) caps layer 1500 / broiler 2500; the tick
  uses density (`herd.head / cap`) in the welfare score
  (`livestock-welfare.ts:98`), and `placement` enforces the cap.
- Broiler weight growth: `avgWeightKg` starts at the chick curve (0.04 kg) and
  gains `min(feedConversionGainKg(0.11, FCR), cohortGrowthPotentialKg)`, with the
  daily-gain ceiling 0.06 kg/day (`livestock-health.ts:288`) and the curve target
  3.5 kg; broiler weight is the maturity gate's input at the sale outlets.

## Alerts and next actions (observable)

`poultryAlerts` (`poultry.ts:934`): no-coop (names `create_housing`), broiler
batch hint, late-sale > 77 d (names `send_to_processing`), `place` due,
hatch due, molt reminder, shell < 80, light < 14.

`poultryNextActions` (`poultry.ts:1040`): `register` (no cycle), `place`
(hatch waiting), `light` (< 14 h), `send_to_processing` (finished broiler),
`manage_livestock action=collect` (`productUnits ≥ 12`), `manage_livestock
action=sell` (eggs in store).

Both are surfaced by `buildObservation` (`observe.ts:6268`) and via
`manage_poultry status`'s `alerts` field.

## The production-side economic consequence

Because `layerLayMultiplier` is `min(1, …)`, a registered layer flock can never
out-produce the unregistered baseline, and its own age clock decays after
maturity. Over a 365-day horizon from registration (60 hens):

| Path | Eggs/yr | Revenue (c) |
|---|---|---|
| Unregistered | 18,615 | 496,400 |
| Registered | 16,734 | 446,235 |

See F-01 in `findings-and-fixes.md`.
