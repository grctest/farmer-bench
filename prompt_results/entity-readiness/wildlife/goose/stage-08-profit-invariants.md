# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for goose through control cost against damage avoided on the host crop, repeat a second season to prove seasonal pressure and controls persist, and report technical support and economics separately.

## Stage verdict

**Not verifiable at runtime; economics fail on source-derived arithmetic.** Invariants and second-season behaviour are implemented in source, but no fixed-seed dispatcher run was performed. The source arithmetic shows the threshold/payback guard is wrong and no goose control can repay under the live damage math.

## Evidence matrix

| Gate | Exact source | Observation | Evidence class | Pass |
|---|---|---|---|---|
| Damage reaches revenue | stage 4 trace (`biologicalYieldPerAcre` → harvest lot) | a lower yield reduces the harvested lot quantity at the same price | source-verified | yes |
| Control cost booked once | `installWildlifeControl` lines 806–818 | one balanced ledger entry; `finance.cashCents` from ledger | source-verified | yes |
| Cap on aggregate damage | `wildlifeFieldFactor` lines 619–620 | `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` per day, 0.03 for goose at pressure 1 | source-verified | yes |
| Threshold guard | `economicThresholdForSpecies` / `wildlifeTreatmentDecision` (stage 3) | threshold ≈ 0.132; reports `treat` with 5,940¢/acre net benefit | source-verified | **no (WLD-GOOSE-01)** |
| Invariants | `assertStateInvariants` (`invariants.ts:256`) → `assertCropAnimalCareState` (`invariants-extra.ts:518`, wildlife block 617–647) | caps, ids, day and value bounds | source-verified | yes |
| Tick durability | `runTick` (`tick.ts:83`) returns state after agronomy; invariant check on every tick | field/wildlife and stand survive the tick | source-verified | yes (structure only) |
| Second season | `wildlifePressure` includes `clock.yearIndex` in the RNG phase; `freshWildlifeObservation` uses year delta; `controls` use `installedYearIndex` | seasonal draw re-keys; observations age out; controls expire after persistenceDays | source-verified | yes |
| Repeatability | same seed/day/year/field/species → same draw | no mutable RNG state | source-verified | yes |
| Fixed-seed 365-day terminal run | — | not executed (no dispatcher probe authorized) | not probed | unknown |
| NAV / scoring | `computeNav` (`scoring.ts:1141`) and the ledger | cash reduced by the control cost; no wildlife asset | source-verified | yes |

## Source-derived reconciliation (goose, per acre)

Assumptions from source: `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000`; goose `damagePerAnimalDay = 0.03`; vulnerable window 0–150; per-day factor is `1 − p × 0.03` at peak (cap 0.18 never binds for one species); crop season growth is ~120 days (corn `to_maturity_c_days = 1425` at roughly 12 GDD/day).

- Maximum seasonal goose yield loss at pressure 1.0: `0.03` of potential yield → `3,000¢/acre`. At pressure 0.5 → `1,500¢/acre`. At pressure 0.25 → `750¢/acre`.
- `repellent` (900¢/acre, 0.38 efficacy, 30-day persistence): best-case saving at peak, applied for its entire 30-day life against a 150-day window = `3,000 × (30/150) × 0.38 = 228¢/acre` (or `285¢/acre` if the crop season is 120 days). Net `−672` to `−615¢/acre`.
- `bird_netting` (3,400¢/acre, 0.70 efficacy, 120 days): best-case saving at pressure 1.0 = `3,000 × (120/150) × 0.70 = 1,680¢/acre`; net `−1,720¢/acre`. Even at 100% efficacy for the whole window, maximum avoided loss would be `3,000 < 3,400`.
- The payback guard nonetheless evaluates `maxLossPct = min(0.18, 0.03 × 120) = 0.18`, `preventable = 100_000 × 0.18 × 0.38 = 6,840¢/acre`, and accepts at observed pressure ≥ `0.132` with a reported net benefit of `5,940¢/acre`. The mismatch is a factor of `120` (exposure days) applied to a per-day damage slope.

**Economic result: not viable.** There is no goose-pressure level at which either published goose control repays its cost under the model's own damage path; the threshold guard nevertheless authorizes purchases.

## Invariants and durability

- `field.wildlife.controls` capped at 4; `observations` capped at 12; observation values finite in 0..1; control ids must be known and install day 1..365 (`invariants-extra.ts`).
- The invariants run on every tick through `assertStateInvariants`; the dispatcher also enforces state integrity after each call.
- No world state is mutated by reads. Controls and observations are plain persisted field records, so they survive phase, day and year boundaries.
- The seeded draw is year-addressed, so a second season is reproducible from the same seed but not identical to season one.
- Expired controls and stale observations are not removed by a Night pass; they age out only on read or when a new control/observation is written. This is bounded and invariant-safe, but a repeated season begins with stale records still present (they are filtered when new writes occur).

## Technical support vs economic viability (reported separately)

- **Technical support:** present in source end to end; no harness crash path or state corruption found. The status/payback hidden-pressure fallback and the schema drifts remain open.
- **Economic viability:** fails on source arithmetic (no goose control can repay); the payback guard is miscalibrated and will mislead an agent.

## Runtime status

No fixed-seed public-dispatcher probe was executed and no `bun test` was run. All claims above are `source-verified`; the "365-day terminal state" and "scoring includes the asset" gates remain unprobed.
