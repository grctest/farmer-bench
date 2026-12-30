# Stage 4 — Energy

**Question.** Does `irrigationEnergyCostCents` charge the higher pumping cost once per
delivered litre?

## Verdict

**Partially — the "once per delivered litre" half is live and correctly posted; the
"higher pumping cost" half is missing.** Evidence: `runtime-probed` (seed 1),
`source-verified`, `doc-verified`.

## What works: one balanced charge per delivered litre

`irrigationEnergyKwh` (`src/farmbench/engine/water-rights.ts:873`) computes
`volumeMl × energyKwhPerMl / clamp(pumpEfficiency, 0.05, 1)` and
`irrigationEnergyCostCents` (`:892`) rounds it once at the catalog tariff. Settlement
(`applyIrrigateCompletion`, `:1913-1935`) charges the **applied/clamped** depth, not the
requested one, and posts a single `utilities` debit / `cash` credit
(`:2060-2071`).

Probe (`probe-readout-gates-energy.seed1.ts`):

- 0.5 mm on 40 acres = 0.08094 ML → 0.22413 kWh → 3 cents (one posting, one event).
- Clamped 1.0 mm order under drought delivered 0.92071 mm → 0.14904 ML → 0.41273 kWh →
  5 cents; one `utilities` posting of 5 cents and `event.costCents = 5` agree.
- `computeNav` reflects the cash debit through `finance.cashCents`; nothing double-books
  the event record.

`lat.md/land-water.md#Water rights` and `#Irrigation timing` both describe the energy path
as dividing by efficiency at 1.8 kWh/ML and 12 cents/kWh.

## What is missing: drought does not raise pumping energy

The lens requires a drought to raise pumping energy per delivered litre. The engine has no
drought input on either energy helper and no uplift anywhere on the settlement path
(`irrigationEnergyKwh` takes only `mm`, `acres`, `well.pumpEfficiency`,
`well.energyKwhPerMl`). The probe settled the **same 0.5 mm pass** with and without a
severity-1 high drought event:

| Arm | volumeMl | energyKwh | costCents |
|---|---|---|---|
| No drought | 0.080937 | 0.224134 | 3 |
| High drought | 0.080937 | 0.224134 | 3 |

The readout agrees: `get_water_status` publishes `settledCostCentsPerMl: 33.23` in both
arms, and `get_observation` `waterBudget.sources[].costCentsPerMl` stays 22. The current
documentation also never promises an uplift — this is the remaining Medium finding (F-02)
carried from the prompt's implementation notes.

## How to fix

1. Add a published drought uplift constant, for example in
   `src/farmbench/engine/water-rights.ts` alongside `DEFAULT_ENERGY_KWH_PER_ML`
   (`DROUGHT_ENERGY_UPLIFT_PCT = 35`), and extend `irrigationEnergyKwh` to accept an
   optional `droughtSeverity` that multiplies the kWh by
   `1 + uplift * clamp(droughtSeverity, 0, 1)`.
2. Thread `droughtSeverityForState(state)` into the settlement call
   (`applyIrrigateCompletion`, `:1913`), the `get_water_status` projection (`:270`), and
   expose the uplift factor on the readout so the agent can price the pass before ordering.
3. Add paired tests: same pass with severity 0 and 1 must differ by the published factor
   while the volume/registration remains once per delivered litre.
4. Update `lat.md/land-water.md#Water rights` to state the drought energy multiplier.

