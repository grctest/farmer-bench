# Gate 3 — Progressive and bounded

**Verdict: Pass.**

Every degradation term is bounded, accumulates over ticks, and settles in integer head/cents.

| Degradation | Progression and clamp | Symbol | Evidence |
|---|---|---|---|
| Ration completeness | `outputMultiplier`: complete 1.0, substitute-only 0.7, incomplete 0.45 (feedlot required `cattle-grain` + `hay`, substitute `silage`) applied to `gainMultiplier` nightly | `evaluateRation`, `herdDiscipline` | `source-verified` |
| Abrupt switch | `RATION_TRANSITION_DAYS = 7`; `healthPenaltyPerDay = 0.6` while `elapsed < 7` | `rationSwitchPenalty` | `source-verified` |
| Phase discipline | `cattlePhaseGainFactor` 1.0 / 0.8 / 0.6 by `cattlePhaseForAgeDays(daysSinceBirth)` | `cattlePhaseForAgeDays`, `cattlePhaseGainFactor` | `source-verified` |
| Feed conversion | `feedConversionAtWeight('feedlot', kg)` from `SPECIES_GROWTH_CURVES.feedlot` (FCR 6, market 650 kg) | `feedConversionAtWeight` | `source-verified` |
| Under/over-weight | `dailyMortality` adds condition, disease and water terms; head loss is integer | `dailyMortality` | `source-verified` |
| Condition drift | `conditionDrift` / `CONDITION_FALLING_SLOPE = -0.05`; `healthPct` clamped 0..100 | `conditionDrift`, `herdSufficiency` | `source-verified` |
| Pen density | `overstock` is 0 below 85% of 60 head (51), then up to 2.0 at 100%; adds to `stressLoad` and crowding mortality | `advanceHerdForTick`, `dailyMortality` | `source-verified` |
| Thermal | `heatIntakeFactor` floors at `HEAT_INTAKE_FLOOR = 0.7`; `thermalLoadMultiplier` clamps 0.75..1.25; mortality rises above 32 °C | `heatIntakeFactor`, `thermalBandsForDay`, `mitigateThermalLoad` | `source-verified` |
| BRD spread | `withinHerdIncidencePct` caps at `WITHIN_HERD_INCIDENCE_CAP_PCT = 2` percentage points/night; prevalence clamped 0..100; `WITHIN_HERD_CONTACT_CAP = 2` | `withinHerdIncidencePct`, `advanceHerdDisease` | `source-verified` |
| Withdrawal | `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)`; overdose ×1.5 label days | `withdrawalTicksRemaining`, `assessTreatmentPrecision` | `source-verified` |
| Manure | `penManureKgPerDay = head * 20 * captureShare`; `manureKg` accrues bounded; `remove_manure` clears what `manureHandlingEconomics` prices | `penManureKgPerDay`, `removeManureLivestock` | `source-verified` |
| Ammonia | capped at `AMMONIA_PPM_CAP = 50`; health debit `0.5` and mortality `0.0002` above 25 ppm | `ammoniaPpmForHerd` | `source-verified` |
| Incident (fire/spill) | `consumeHerdIncidentTick` caps grade write-down at 0.5, decays 25%, max 8 history entries | `consumeHerdIncidentTick`, `applyHerdIncidentTick` | `source-verified` |

## Bounding notes

- Integer head/cash: `dailyMortality` returns an integer `headLost`; all ledger amounts are
  `Math.round` integer cents (`postLedgerEntry`).
- Year boundary: `daysRemaining` decrements daily and disease clears at 0; `conditionScore`,
  `avgWeightKg`, `healthPct`, `manureKg`, `treatments` and `quarantine` are not reset by
  `advanceHerdForTick` at day 365 (gate 5).
- No path mints negative prices; `applyLateSaleDiscountCents` floors at 0. It is unarmed for
  feedlot (F-02).
- The `overstock` band only starts above 85% of the cap, so a pen at 51-60 head pays
  crowding while a pen at 48 does not; the welfare space score has its own steps at
  0.6/0.85/1.0.
