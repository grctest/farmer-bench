# Causal-chain matrix — broilers

Seed 1 / standard / full / herd / baseline / standard / pragmatist / 365d.
Runtime not re-probed. `S` = source-verified, `D` = committed-artifact, `N` = not verified.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Buy, feed, water, keep litter | phase from age (starter≤21/grower≤42) | gain at calibrated FCR | n/a | herd seams | paid chores | quiet | grade A if welfare≥65, health≥85 | lot via `livestockProductLotAmounts` | S/D |
| Neglected | Skip feed/water | reserve share <1, hunger/thirst tiers | condition drift, mortality (`dailyMortality`:196) | batch-wide | health/condition persisted | restore water/feed | herd status | lower grade | mortality settled (D) | S |
| Delayed | Wet litter, skip brooder | litter −2/night (:953) | health debit below 40% (:958) | shared pen air | `litterConditionPct` | `manage_litter` 1400c | `SPECIES_CHORE_MISSED` | welfare premium falls | none | S |
| Severe/repeated | Overstock + heat + water outage | crowding mortality term (`dailyMortality`:235), heat intake loss (`heatIntakeFactor`) | mass mortality, C grade | whole batch + load | mortality debt | thin, mitigate, dispose | thermal/care alerts | refused or C | disposal compounding (D) | S for terms; N for full chain |
| Cross-entity | One sick bird | disease active → grade `processing` (:907-912) | prevalence grows | batch → processor load | quarantine | treat/vaccinate | prevalence notice (D) | processor refuses | not verified | S for grade; D/N for spread |
| Year-boundary | Carry disease/disposal clock across rollover | date ordinals | no reset in read code | same herd | seams/disease/disposal persist | as above | as above | next-cycle sale blocked | not re-probed | N |
| Recovery | Treat with withdrawal + pickup | treatment record, withdrawal ticks | health recovers once | n/a | history retained | vet + pickup cost | alerts clear | gate reopens after withdrawal | once-only guards | S/D |
| Bypass: underweight/withdrawn | Send immature or withdrawn load | gate `IMMATURE_BATCH` / `withdrawal` reason | n/a | n/a | n/a | wait | code + days remaining | refused | no head removed | S |
| Bypass: caller label | Pass `carcassGrade:'A'` for a sick batch | grade carried from caller (:1022) | could misprice outlet | n/a | n/a | n/a | n/a | **possible upgrade seam** | not verified downstream | S (seam) |
| Late sale | Hold past `daysToMarket+14` | late flag (:670-673) | 5% haircut (`applyLateSaleDiscountCents`:446) | n/a | n/a | sell earlier | late flag | reduced payout | integer cents | S |
