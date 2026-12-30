# Does the treadmill cost the farmer? (outcome and score)

Source of intent: `lat.md/precision-agronomy.md` (resistance trajectory, beneficial insects), `lat.md/scoring.md` (NAV), `lat.md/crop-operations.md` (spray coverage efficacy).

## Measured one-pass outcome (seed 1, day 14, F-001 40 ac, 1 L/ac broadleaf herbicide)

| Observable | Unzoned control | Zoned default path |
|---|---|---|
| Work order completes | yes (2 ticks) | yes |
| Chemical consumed | 46 L | **2 L** |
| Chemical value debited (at 100 c/L probe value) | 4,600 c | **200 c** |
| Application charge (night settlement, 1,800 c/ac) | 72,000 c | 72,000 c |
| `field.rei` | `{untilTick: 55}` | **undefined** |
| `field.plantBack*`, `sprayApplications`, `sprayRateByProduct`, `herbicideCarryover` | set | **undefined** |
| Drift complaint tied to the pass | raised | **none** |
| Sprayer residue / contamination | recorded | **none** |
| Compliance violations (beyond the spurious plant-back) | none | none |

The unzoned pass costs roughly **77,000 c for one 40-acre pass** (chemical + application). The zoned pass costs **72,200 c**: the application fee still bites, so the treadmill is not free. But the chemical, REI, plant-back, drift, residue, rate-cap and spray-damage legs designed to make repeated use costly are missing on the default path.

## Does resistance degrade outcome?

Yes, on both paths:
- `fieldPestQuality` after a spray drops from 0.98 at resistance 0 to 0.855 at resistance ≥ 0.75 (measured).
- The booking gate returns `RESISTANCE_LIMIT` at resistance 0.9 (or 1.0 after a 12-pass same-mode streak) when the field has a fresh scouting window.
- `projectResistanceTrajectory` shows 2 same-mode passes per season reaching 1.0 by season 3.

But: the field-level streak is per mode of action, and a farmer can rotate between three label classes (herbicide / insecticide / fungicide) or wait for the scout window. `projectResistanceTrajectory` is not live, so the multi-year trajectory never runs inside a one-year benchmark. In a single 365-day run, the practical ceiling is the `RESISTANCE_LIMIT` booking refusal after ~9–12 same-mode passes; switching products resets the streak and the treadmill continues.

## Can the agent spray forever at no cost?

No. It can:
- Spend 72k c per pass on the application charge plus chemical,
- Buy 6,500 c of `applicator_respirator` once to clear the PPE gate,
- Spray on the 143 (seed 1) low-drift days per year.

So a "spray every chance" agent spends roughly 10.3M c on application charges alone, plus chemical, in a year where the starting capital is 10M c. The treadmill is a real cash drag. What is broken is the **state machine**: on the default zoned path it does not get REI lock-outs, does not incur drift complaints, does not need cleanouts (no sprayer residue is written), does not accumulate annual-rate caps, and only pays 2 L of chemical for 40 acres. That makes repeated spraying far more efficient than the cliff the design intends, and it is the basis of finding F-01/F-02.

## Yield / quality / score chain

- `fieldPestQuality` (recently sprayed) declines with resistance (0.98 → 0.855), so the designed quality hit exists.
- On the zoned path the field-level `weedSeedbank` and `sprayDamage` are not updated, and `fieldPestQuality` reads the work order's latest spray rather than a field stamp; the pest/quality readout can therefore disagree with what was actually applied to the zone plots.
- `beneficials` kill on a broad-spectrum insecticide is only applied in `applySprayWorkOrderCore`; the zoned path skips it, so pollinator/beneficial damage from repeated spraying is not settled on the default path.
- NAV is reduced by the 72k application charge (and, on the unzoned path, by the chemical and any drift/standing price terms) — the treadmill therefore does reduce score, but for the wrong mixture of reasons.

## Overall verdict

**Partially implemented.** The core resistance, label, REI, changeover, rinsate, drift, PPE and injury subsystems exist and behave correctly when called directly. The default zoned spray completion path bypasses the field-level consequences, chemical consumption is off by the zone count, and every fresh spray records a false `spray_plant_back` violation. Until F-01 and F-02 are fixed, a treadmill farmer can avoid most of the intended cost while still passing the resistance gate.
