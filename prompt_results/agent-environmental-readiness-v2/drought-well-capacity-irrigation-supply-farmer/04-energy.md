# Stage 4 — Energy: does drought raise the pumping cost per delivered litre?

Lens question: *does `irrigationEnergyCostCents` charge the higher pumping cost once per delivered
litre?*

## Intended design

- `lat.md/land-water.md#Water rights`: "Annual volume, well flow and irrigation energy cost are
  capped by water rights"; `irrigationEnergyCostCents` prices pumping, with
  `DEFAULT_ENERGY_KWH_PER_ML` pumping efficiency and a published cents/kWh rate.
- `lat.md/land-water.md#Irrigation timing`: `irrigationEnergyKwh` divides by pump efficiency
  (0.05..1) at 1.8 kWh/ML and `irrigationEnergyCostCents` prices the result at 12 cents/kWh in
  whole safe-integer cents.
- `lat.md/scoring.md#NAV and outcomes`: cash is part of NAV, so a posted energy bill is a real
  score consequence, not a cosmetic ledger note.
- The prompt's own post-remediation note: "**Remaining high-priority caveat:** drought discounts
  well capacity but never raises the pumping energy charged per delivered litre."

## What works (source-verified)

1. **Cost settles once per delivered (pumped) litre.** At completion,
   `applyIrrigateCompletion` computes `volumeMl` and `energyKwh` from `appliedMm` — the clamped
   volume actually pumped — not from `effectiveMm` (the soil gain after stage weight, pivot
   uniformity and setbacks): `water-rights.ts:1911–1917`. `costCents` uses the same `appliedMm`
   (1927–1932). Pumping an over-capacity pass therefore cannot be charged for water never moved.
2. **Tariff is state-derived, not caller-priced.** `tariffCentsPerKwh` comes from the purchased
   right's `energyCostCentsPerKwh`, with source-type literals only as legacy fallbacks
   (1920–1926); `buy_water_right` sets that field from the catalog and echoes caller-supplied price
   keys in `ignoredArgs` (`water.ts:361–367,452–455,496`).
3. **The bill is real money and real NAV.** `postLedgerEntry` debits `utilities` and credits
   `cash`, and `finance.cashCents` is decremented (`water-rights.ts:2072–2089`).
   `computeNav` → `collectRawSums` includes `cash: state.finance.cashCents`
   (`scoring.ts:839,1032–1038`), so the energy debit lowers the scored asset value.
4. **Advisory and settlement share the same formula.** `get_water_status` uses
   `irrigationEnergyCostCents` for `projectedEnergyCostCents` (`water.ts:263–272`), so the number
   shown before the order uses the same helper as the posted cost (modulo the tariff default).
5. **Whole-cent safe-integer guard.** `irrigationEnergyCostCents` rounds and rejects non-finite /
   unsafe / negative results (`water-rights.ts:898–907`); `irrigationEnergyKwh` clamps efficiency
   to 0.05..1 and rejects bad `energyKwhPerMl` (879–888).

## What is broken (the headline finding)

**F1 — there is no drought term anywhere in the energy path.** `irrigationEnergyKwh`
(`water-rights.ts:873–889`) computes `(litres / LITRES_PER_ML) * (energyPerMl / efficiency)` where
`energyPerMl` is `well.energyKwhPerMl`, fixed at well creation from the catalog
(`defaultWell` line 240, `acquireWaterRight` line 339). `irrigationEnergyCostCents` (892–908) only
adds the tariff. Neither signature accepts `droughtSeverity`, and a search for
`energyKwhPerMl|drought.*energy|energy.*drought` across `src/farmbench` finds no modifier after
creation. Consequences:

- The same delivered litre costs the same cents in a high-severity drought as in a normal year.
  A lower water table / greater lift is never represented.
- Because `wellCapacityMm` *does* cut deliverable volume by 25% at severity 1, drought actually
  makes a full requested pass **cheaper in total** (fewer litres pumped), while the per-litre
  figure stays flat. The net cash effect is ambiguous rather than a clear penalty — exactly why a
  paired counterfactual (F3) is needed.
- The orientation surface inherits the gap: `get_water_status.projectedEnergyCostCents` and
  `sources[].settledCostCentsPerMl` (`water.ts:182–187,261–272`) are drought-invariant, so even a
  careful agent cannot observe the missing cost.
- `waterPriorityAdvisory` curtailment risk and `droughtSeverity` on the water readout change, but
  **price never changes**. This is the suspected dead/advisory seam, confirmed.

## Exact fix (authority, not a UI patch)

Introduce one drought-lift factor owned beside `droughtAvailabilityForSource`, e.g.
`droughtPumpingLiftFactor(sourceType, severity)` (a bounded multiplier ≥1), and:

1. Add an optional `droughtSeverity`/`sourceType` input to `irrigationEnergyKwh` and
   `irrigationEnergyCostCents` and multiply `energyPerMl` by that factor exactly once.
2. Thread the same state-derived `droughtSeverityForState(state)` used by `wellCapacityMm` into
   the settlement call at `water-rights.ts:1913–1932`.
3. Publish the factor and resulting kWh/cents on `get_water_status`
   (`tools/registry/water.ts:261–307`), `FieldWaterBudgetView`
   (`water-rights.ts:2113–2129`) and `waterService` (`observe-alerts.ts:3843–3882`), so the
   orientation and settlement numbers reconcile.
4. Register the factor in `catalog/source-register.ts` / `catalog/provisional.ts` if it is an
   estimate, so it is not presented as calibrated.

**Stage verdict:** BROKEN. The "once per delivered litre" half works; the "higher pumping cost"
half does not exist. This is the top finding F1 and the reason the overall verdict is not READY.
