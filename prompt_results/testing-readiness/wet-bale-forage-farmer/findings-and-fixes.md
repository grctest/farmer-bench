# Findings and fixes - wet-bale forage farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | The "avoid the barn cost" premise has no price: `FORAGE_STORAGE.barn.costCentsPerKg` is 0 (`src/farmbench/engine/forage-constants.ts`), so storing under roof is free up to 60,000 kg and the field-stack decision is driven only by capacity and spoilage. | Either charge barn holding (e.g. the bunker's 1 cent/kg or an upkeep-linked rate) or state explicitly in `lat.md/crops.md#Forage enterprise` that barn storage is free at capacity. |
| F2 | Low | Losses floor to whole kg: `lossKg = floor(trackedKg * dailyLossRate)` in `src/farmbench/engine/forage.ts#advanceForageNight`. At the field rate a lot under ~25 kg loses nothing, and the quality drop uses the same `roll < dailyLossRate` predicate, so a tiny wet lot can sit indefinitely at full quality. | Track kg loss as a decimal/fixed-point remainder on the lot (or force at least 1 kg loss when `trackedKg * rate >= 0.5`), and decouple quality decay from the mass-loss roll. |
| F3 | Info | Mass loss and quality downgrade share one seeded roll per lot-day (`roll < dailyLossRate`), so a lot never loses mass without also losing a quality point (and vice versa). If independent hazards were intended, this is over-correlated. | Draw a second index for quality (the stream is stateless and index-addressed), or document the single-roll design. |
| F4 | Info | A bale between the safe band ceiling and the severe gate is accepted (only >= severe is refused) and gets `combustionRiskPct`; its price is already discounted by `moistureFactor` 0.75. This is intended but easy to read as "wet bales are fine". | Add a baling-time warning in `manage_forage` output naming the stamped risk and the barn alternative. |

## What held

- Storage-kind monthly loss is live, moisture-multiplied and consumed from the same hay lot the ration reads.
- Wet bales carry a persisted combustion risk that rolls on its own Night stream, burns at most 20% of the lot and posts a balanced loss with a notice; baling at or above the severe gate is refused.
- Quality degrades from persisted moisture/heating; unsaleable lots are marked; lab RFV revalues through the same published factor.
- Losses are integer and reconciled with the ordinary inventory lot; capacity refuses intake rather than overfilling.
