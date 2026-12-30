# Stage 2 — Winter survival curve

## Scope

`apiaryWinterSurvivors`, `CALIBRATED_APIARY`; is the calibrated loss curve live and affecting colony counts?

## Design intent

- `lat.md/livestock.md#Apiary` — the calibrated winter-loss curve lives in `CALIBRATED_APIARY` and is re-exported by `bees.ts`.
- `lat.md/livestock.md#Apiary#Winter ration and honey storage` — a full ration and a treated, queenright colony sit at the band floor; feed deficit, mite load and queenlessness raise the loss.
- `lat.md/nutrient-herd-detail.md` — reserves and mortality are shared state, so store state must drive the loss settlement.

## Source trace (source-verified)

- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY` publishes `winterLossPct: { min: 25, max: 35 }`, `winterReserveLbPerHive: 60`, pollination and Varroa bands.
- `src/farmbench/engine/calibrated-livestock.ts#winterLossFraction` computes the live per-colony loss:
  `base = (25 + 35) / 2 / 100 = 0.30`, plus `0.20 * feedShare`, plus `0.25 * miteShare`, plus `0.15` when queenless, clamped to `0.9`.
- `src/farmbench/engine/bees.ts#createApiarySystem` rolls each colony at `completedClock.day === 365 && phase === 'night'` using `uniform(seed, 'apiary', 365, rngPhaseCoordinate(yearIndex, 'winter_loss', 'colony', colonyId), 0) >= loss`. Survivors persist with `springSurvivors`; removed colonies are dropped from `state.apiary`, written off to `losses`/`apiary`, and reconciled against accepted pollination contracts (`APIARY_CONTRACT_CANCELLED` + once-only deposit refund).
- `src/farmbench/engine/bees.ts#createApiarySystem` feeds the draw from the pre-settlement deficit snapshot `feedDeficitAtLoss`, so extra syrup genuinely lowers the loss.

## Is the calibrated curve live?

**Yes, through `winterLossFraction`.** `apiaryWinterSurvivors(hives)` itself is advisory only: current callers are limited to the notice text (`"calibrated expectation X survivors; advisory, removals are per-colony rolls"`). That matches the documented distinction in `lat.md/livestock.md` that calibrated projections are advisory while the per-colony draw is the authority.

## Runtime probe (fixed seed `1`)

Apiary-only 365-day simulation using the real `createApiarySystem`, four established colonies per arm:

| Arm | Survived | Terminal state | APIARY_WINTER_LOSS notice |
|---|---|---|---|
| Managed (fed + treated) | 3 / 4 | health 100, mite 0.08, pop ~13,011, apiary value 51,273c | 1 of 4 lost (expectation 2.8) |
| Neglected (no feed, no treatment) | 2 / 4 | health 0, mite 1.00, pop 5,636, apiary value 0c | 2 of 4 lost (expectation 2.8) |

The managed arm lost fewer colonies and retained full-health hives; the neglected arm's survivors were functionally dead (health 0, hive value 0). The raw loss rolls differ by colony, as intended.

## What works

- The calibrated band is the live base of the loss function.
- Feed deficit, mite load and queen status all shift the loss fraction.
- Removed colonies are deleted from state, asset value is written off to the ledger, and contracts are reconciled rather than left pointing at deleted colonies.
- The notice reports the expected survivor count for comparison.

## What is broken or missing

1. **Settlement lands on the final tick of a 365-day run (Medium, structural).**
   Winter loss is keyed to `day === 365 && phase === 'night'`. In a single-year benchmark that is the last tick: survivors never get to produce spring honey or settle a pollination contract inside the scored window. The reward for overwintering is limited to retained hive asset value and the avoided write-off. Use `--years 2+` (the CLI supports it) to exercise spring recovery.
   *Fix (product/test):* include a multi-year reference run or an explicit "overwinter" check that rolls into the following spring in the scoring/validity suite, and document the horizon in the prompt.

2. **`apiaryWinterSurvivors` is advisory-only (Low, by design).**
   It is used for the notice string, not to cap or shape removals. If a run is expected to track the calibrated expectation closely, the binomial spread of per-colony rolls should be documented; the notice text already says "advisory".
   *Fix:* expose `calibratedWinterSurvivors(expected)` in orientation so agents can compare their apiary to the band, or leave as-is with the advisory wording.

3. **Zero-population survivors would persist in state (Low).**
   `settleApiaryWinterAndStorage` can reduce `population` to 0 at the day-60 deficit settlement, but the apiary entry is not auto-disposed. Only winter loss (`day 365`) filters the array. An agent must call `manage_bees action=dispose_colony` to clear a dead colony.
   *Fix:* optionally drop `colony.population <= 0` entries at the same settlement point or surface `apiary:dead` (already present) prominently.

## Stage verdict

**Live and consequential.** The calibrated loss band drives the per-colony winter draw and colony removals; `apiaryWinterSurvivors` is an advisory expectation string, not the settlement authority.

## Evidence

- `source-verified`: `calibrated-livestock.ts#CALIBRATED_APIARY`, `#winterLossFraction`, `#apiaryWinterSurvivors`; `bees.ts#createApiarySystem` winter block; contract reconciliation helpers.
- `runtime-probed`: seed `1`, managed vs neglected 365-day apiary probes (results above).
- `unit-test`: `tests/unit/engine/bees-w7-environmental.test.ts` — "winter settlement removes colonies and records survivors", "a fed, treated, queenright colony survives the same winter".
