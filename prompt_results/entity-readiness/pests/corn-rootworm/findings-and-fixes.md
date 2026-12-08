# Findings and fixes: corn_rootworm

Ranking: Critical / High / Medium / Low. Counts: Critical 0, High 0, Medium 1, Low 4.

## CR-M1 (Medium) — Insect harvest settlement is priced by disease pressure

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1234-1256`
  (`settlementProfile` / `pestValueFactor`) and `:1280-1295` (`pestEconomics`).
- **Why it matters:** `settlementProfile` is selected from
  `{weeds:0, insects:0, disease: diseasePressure}`. A persisted insect profile
  (e.g. `corn_rootworm`, stamped at `agronomy.ts:2071`) is recovered via
  `persistedProfileId`, and then `pestSettledValueFactor` is called with
  `pressure: diseasePressure`. The rootworm loss band (maxLoss 0.25, efficacy
  0.75) is therefore driven by gray-leaf-spot wetness pressure, not rootworm
  pressure. If no insect profile persisted, the branch silently uses the disease
  profile and `pestValueFactor` stays 1. The booked `pestEconomics` metadata is
  equally mis-attributed.
- **Exact fix:** persist the per-guild pressure at stamp time (a
  `settledPestPressure` beside `settledPestProfileId` in `cropQuality`) and pass
  that value, not `diseasePressure`, to `pestSettledValueFactor` /
  `pestSettlementEconomics`. Alternatively restrict the branch to
  `settlementProfile.kind === 'insect'` and use a persisted insect pressure.
- **Positive regression:** corn field, seed 42, threshold scouting + rootworm pressure;
  assert the lot's `pestEconomics.profileId === 'corn_rootworm'` and that
  `pestEconomics.pressure` equals the persisted insect pressure, not the
  gray-leaf-spot infection pressure.
- **Negative regression:** same field with high gray-leaf-spot wetness but zero
  rootworm history; assert `pestValueFactor === 1` for the insect branch (no
  rootworm band priced from disease).
- Re-verified: `crop-completion-harvest.ts:1235-1253` (profile chosen with `{weeds:0, insects:0, disease:diseasePressure}` plus `persistedProfileId`; value factor always fed `diseasePressure`) and `:1280-1289` (`pestEconomics` equally mis-attributed) - source-verified. Two additional precision notes from the re-read: `:1245-1249` also short-circuits the insect band to 1 when `diseasePressure <= 0` even with a persisted insect profile, and the same pressure is simultaneously priced as gray leaf spot in the disease branch (`:1004-1028`), so the loss can be charged twice.

## CR-L1 (Low) — Degree-day pressure band is advisory-only

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts:905-923` (`pestDegreeDayPressure`),
  `:1062-1108` (`pestDailyGrowth`).
- **Why it matters:** documented caveat V-03; the band never settles loss. This
  is a known gap, not a regression.
- **Fix:** label the helper advisory in its JSDoc (it is) and keep it out of
  settlement; no code change required unless the band is promoted.
- **Positive regression:** forecast alert still fires from the band.
- **Negative regression:** removing the band must not change any harvested lot value.
- Re-verified: `pestDegreeDayPressure` (`pests.ts:905-923`) is called only from `observe-alerts.ts:1930` and `field-work-advisory.ts:232`; `pestDailyGrowth` (`:1062-1108`) has no caller outside pests.ts/tests - source-verified.

## CR-L2 (Low) — Threshold alert collapses all guilds to one scalar

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts:667-677` (`pestObservationAlerts`).
- **Why it matters:** the persisted scouting `pressure` is the max of the three
  guilds, then is passed as weeds=insects=disease. Profile selection therefore
  falls to registry iteration order (rootworm before gray leaf spot on corn),
  so the alert may name the wrong pest for the observed guild.
- **Fix:** persist the guild-specific components in the scouting entry and feed
  them to `profileForCropState`.
- **Positive regression:** a disease-dominant scout read alerts gray_leaf_spot.
- **Negative regression:** an insect-dominant read still alerts corn_rootworm.
- Re-verified: `pests.ts:667-677` passes the one accumulated scalar as weeds=insects=disease; `corn_rootworm` (`:349`) precedes `gray_leaf_spot` (`:377`) in registry order - source-verified.

## CR-L3 (Low) — `projectResistanceTrajectory` has no production caller

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts:1192-1227`.
- **Why it matters:** it is a multi-season projection helper only; the live
  resistance path is `fieldMoaResistance` using `resistanceFactorAfterSpray`.
  The prompt note that it is "consumed" is inaccurate.
- **Fix:** none required; document as advisory, or wire it into a resistance
  advisory tool if a multi-season readout is wanted.
- **Positive regression:** advisory tool prints projected trajectory.
- **Negative regression:** removing it does not change `fieldMoaResistance`.
- Re-verified: `projectResistanceTrajectory` (`pests.ts:1192-1227`) has no reference outside its definition (grep) - source-verified.

## CR-L4 (Low) — Treatment cost is advisory, not charged per acre

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts:304-312`, `:963-1019`; spray charges
  product inventory at `field-work.ts:352-407`.
- **Why it matters:** the 2,600¢/acre figure drives threshold/benefit math but no
  ledger entry charges exactly that; the real cost is the product lot, machine
  hours and labour. This is defensible but it means `netBenefitCentsPerAcre` is
  not the realized cash delta.
- **Fix:** if exact reconciliation is required, post an application-fee ledger
  line equal to `pestTreatmentChargeCents(profile, acres)` on spray completion,
  or document the inventory-based cost authority.
- **Positive regression:** a completed rootworm spray debits the product lot and
  the advisory net benefit reconciles to the realised delta within the fee.
- **Negative regression:** a below-threshold spray is refused and no charge posts.
- Re-verified: `pestTreatmentChargeCents` (`pests.ts:304-312`) prices `pestTreatmentDecision` (`:963-1019`); the only ledger-side use is `weedCompletionCharges` for `operation === 'weed'` orders (`agronomy.ts:770-811`), while a rootworm spray is a `spray` order (`field-work.ts:173`) charged through product inventory - source-verified.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| CR-M1 | Confirmed | `crop-completion-harvest.ts:1235-1253,1280-1289` |
| CR-L1 | Confirmed | `pests.ts:905-923,1062-1108`; only advisory callers |
| CR-L2 | Confirmed | `pests.ts:667-677,349,377` |
| CR-L3 | Confirmed | `pests.ts:1192-1227` no production caller |
| CR-L4 | Confirmed | `pests.ts:304-312,963-1019`; `agronomy.ts:770-811` |

No finding was corrected or invalidated and no new defect was established beyond CR-M1's scope; the two precision notes above are recorded under CR-M1 rather than as separate findings because they share its root cause.
