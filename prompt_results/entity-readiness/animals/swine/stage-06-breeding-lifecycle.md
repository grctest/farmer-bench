# Stage 06 — Breeding and lifecycle timing

## Scope

Sow 240 d / BCS 2.5 eligibility; 114 d gestation; 10-piglet litter; 160-day
farrowing interval; 0.4 replacement; 900-day lifespan; 1.5→7→140 kg in 120 d;
colostrum window.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action:breed`, `parturition`, `colostrum`, `growth_curve`; `get_livestock_guide` |
| Reachable | Pass | source-verified | `BREEDING_WINDOWS.sow`; `rebreedingStatus`; sow farrowing stamp gate |
| Executed | Pass | source-verified | `breedLivestock` enforces age/condition and 160-day interval; `advanceHerdGestation` farrows on Night |
| Effective | Pass | source-verified | breeding window values live; litter accumulator yields 10; lastFarrowing stamps set; colostrum window 2 d |
| Observable | Pass | source-verified | `breeding` block in herd detail; `colostrum` block; `get_livestock_guide` gestation 114 |
| Settled & durable | Pass | source-verified | `breeding`, `litterAccumulator`, `lastFarrowingYearIndex/Day`, `colostrum` persisted |
| Repeatable | Pass | source-verified | interval enforced across cycles and year boundary (ordinal math) |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Breeding windows | `sow: {minAgeDays:240, minConditionScore:2.5, gestationDays:114}` | `livestock-breeding.ts:43` | source-verified |
| Reproduction curve | `sow: gestation 114, voluntaryWait 5, targetInterval 160, litterSize 10` | `livestock-growth.ts:434-439` | source-verified |
| Handler | rejects `already bred`, `REBREEDING_TOO_SOON` (from farrowing stamp < 160 d), `BREEDING_NOT_READY` (age<240 or BCS<2.5); ignores `gestationDays` override | `registry-livestock-husbandry.ts:230-400` | source-verified |
| Night authority | `advanceHerdGestation` advances `daysBred` each Night; on term adds `floor(accumulator + litterSize)`, reopens sow, stamps `lastFarrowing*`, applies `gestationLossProbability` | `livestock-breeding.ts:241-345`; `livestock-tick.ts:787` | source-verified |
| Weather coupling | `thiConceptionPenalty` / `gestationLossProbability` consume day tMax/rh | `livestock-breeding.ts:354-390` | source-verified |
| Colostrum | `recordHerdBirth` at farrowing; `colostrumStatus` window 2 d; `colostrumMortalityInputs` raises neonatal mortality | `livestock-tick.ts:1887`; `livestock-nutrition.ts:38,382-460` | source-verified |
| Growth | `SPECIES_GROWTH_CURVES.swine` birth 1.5, wean 7, market 140, days 120, peak gain 0.85 | `livestock-growth.ts:75-87`; `weightAtAgeKg` 179-203 | source-verified |
| Ledger / NAV | litter head increases herd value; mortality settles via shared ledger | `livestock-tick.ts` | source-verified |

## Findings

- **SW-02 (High)** — role-scoped baselines (`swine_sow` FCR 6 / 160 d;
  `swine_nursery` FCR 1.8 / 42 d) exist but have no production caller; the
  live tick always uses the `swine` (finisher) baseline.
- **SW-04 (Medium)** — bought swine have `purchase_age_days: 180`, past the
  120-day curve endpoint; the "120 days to 140 kg" cycle is not runnable from
  purchase.
- **SW-11 (Low)** — `weightAtAgeKg('swine', 21)` = 63.4 kg; 7 kg is reached at
  ~1.45 d, so the weaning waypoint is not honoured.
- **SW-12 (Low)** — colostrum observation fields use cattle labels for piglets.
- Gestation consistency: catalog `114 d gestation` == `BREEDING_WINDOWS.sow.gestationDays` 114 (no drift).

## Verdict

**Fully functional** for the breeding gate, 114-day gestation, 10-piglet
litter, 160-day interval, aged-sow cull and colostrum mechanism. Growth-curve
weaning and role baselines need fixes (SW-02/04/11).

