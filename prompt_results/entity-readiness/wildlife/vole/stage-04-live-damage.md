# Stage 4 — Live damage path into yield / lot quality

Verdict: **fully functional** (source-verified). The opt-in seam, the absent-seam
identity, the capped damage math, and the flow into persisted crop quality and the
harvest lot are all present.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| Factor is exactly 1 without the seam | `wildlife.ts#wildlifeFieldFactor` lines 510–512: `if (wildlife === undefined || daysPlanted < 0) return 1` | source-verified | Pass |
| Factor applies seeded pressure × per-animal-day damage × remaining efficacy, capped at 0.18 | lines 515–529: loops `WILDLIFE_IDS`, skips non-vulnerable/below-floor species, `damage += speciesPressure * damagePerAnimalDay * remaining`; `capped = min(0.18, damage)`; returns `round((1-capped)*1000)/1000` | source-verified | Pass |
| Control efficacy actually reduces damage | `wildlife.ts#wildlifeDamageRemainingForSpecies` (410–429) returns `min(remaining, 1-efficacy)` per targeting active control; `controlEfficacy` (272–291) decays by `habituationPerDay` and expires after `persistenceDays` | source-verified | Pass |
| Vulnerability uses the same run-day coordinate as the seasonal peak | `wildlife.ts#wildlifeVulnerableOnDay` (486–498): requires `daysPlantedFor >= 0` and `vulnerableFromDay <= clock.day <= vulnerableToDay` | source-verified | Pass |
| Feeds `fieldPestQuality` as an optional trailing factor | `src/farmbench/engine/agronomy.ts#fieldPestQuality` signature has `wildlifeFactor = 1` (line 1034), validates `[0,1]` (1050–1056), applies `withWildlife` in both the sprayed branch (1086–1088) and the untreated branch (1101–1107) | source-verified | Pass |
| Agronomy tick is the live caller | `agronomy.ts` line 1742 passes `wildlifeFieldFactor(field, context.completedClock, seed)` into `fieldPestQuality` for every field with a stand; `createAgronomySystem` is a standard tick system (`systems.ts` line 138) | source-verified | Pass |
| Damage reaches persisted stand quality, not just a scouting note | `agronomy.ts` line 2033 stores `pestQuality: pestQ` into the quality channels passed to `advanceFieldCrop` (1996–2056); `crop-completion.ts#advanceFieldCrop` (1848+) spreads the field and updates the stand; `phenology.ts` lines 781–827 compute `dailyQuality`/`cumulativeQuality` via `dailyQualityProduct` and persist them at night | source-verified | Pass |
| Pest channel is load-bearing for host crops | `phenology.ts#dailyQualityProduct` (830–868) multiplies `pestQuality ** sensitivity`; `CROP_STRESS_WEIGHTS` gives pest weight 0.15 (corn/alfalfa) and 0.22 (soybean), lines 879–892 | source-verified | Pass |
| Harvest reads persisted quality | `crops.md` documents biological yield from `yieldPotentialPerAcre × cumulativeQuality` and `harvestQualityOverlay`; `phenology.ts` line 803 uses `yieldPotentialPerAcre * cumulativeQuality` for the persisted biological yield | committed-artifact / source-verified | Pass |
| Hidden pressure is not published by the observation path | `wildlifeObservation` uses a separate `'scout'` phase and `20+index` draw offsets (`wildlife.ts` 245–266); `observe.ts` `wildlifeObservation` field is `basis:'advisory-projection'`, `settlementInput:false` (1206–1216) | source-verified | Pass |
| Observation-only readers can still see an exact hidden-derived factor | `registry/wildlife.ts#get_wildlife_status` line 219 publishes `fieldDamageFactor: wildlifeFieldFactor(...)`; on a stale sighting lines 204–208 fall back to hidden `wildlifePressure` for recommendations | source-verified | **Finding WLD-VOL-01 (Medium)** — see stages 6/8 |

## Complete trace

- **Public tool/action and exact schema:** scouting is the opt-in
  (`scout_wildlife`, `fieldId`/`field_id`, phase `M/A/E`); its description explicitly
  states "Scouting activates the wildlife damage model for this field".
  `get_wildlife_status` (phase `'*'`, readOnly) exposes `fieldDamageFactor`.
- **Registration and availability predicate:** both in `wildlifeToolEntries`
  (orders 91.1, 91.3); no `available` gate; reachability requires a field, a planted
  stand (`daysPlantedFor >= 0`) and a `field.wildlife` seam.
- **Handler:** `registry/wildlife.ts#scout_wildlife.invoke` (37–128);
  `#get_wildlife_status.invoke` (190–283).
- **Engine mutation:** `wildlife.ts#recordWildlifeObservation` (771–826) writes the
  seam; the damage factor itself is a pure recomputation, not stored state.
- **Scheduler/Night caller:** `createAgronomySystem` calls `wildlifeFieldFactor` on
  each field every tick; `phenology.ts#advanceFieldCrop` folds the daily quality into
  `qualityHistory` and, at night, `cumulativeQuality`/`biologicalYieldPerAcre`.
- **Persisted state and invariants:** `field.cropStand.cumulativeQuality`,
  `field.cropStand.qualityHistory[].pestQuality`, `field.cropStand.biologicalYieldPerAcre`;
  `field.wildlife` carried by object spreads across ticks (no rollover pruner found in
  `src`). Invariants: `invariants-extra.ts` lines 566–595.
- **Observation/alert:** high observed pressure raises `wildlifeAlerts` with an
  enabling tool; the field observation publishes a null-pressure advisory projection
  on stale sightings (`observe.ts` 1203–1216).
- **Ledger/NAV settlement:** none at the factor stage; damage reduces the eventual
  harvested lot's value via quality, and the lot is priced through the standard sale
  path (no wildlife-specific sale outlet exists, so no gate asymmetry to exploit).
- **Exact source symbols:** `wildlifeFieldFactor`, `wildlifeVulnerableOnDay`,
  `wildlifeDamageRemainingForSpecies`, `controlEfficacy`, `fieldPestQuality`,
  `withWildlife`, `advanceFieldCrop`, `dailyQualityProduct`, `CROP_STRESS_WEIGHTS`,
  `createAgronomySystem`.
- **Evidence class:** **source-verified** (the harvest pointer to `cumulativeQuality`
  is additionally supported by the committed `crops.md` design doc).
