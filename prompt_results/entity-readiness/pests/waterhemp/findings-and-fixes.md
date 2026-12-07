# Findings and fixes - waterhemp

Severity counts: Critical 0, High 0, Medium 3, Low 2. All findings are
**source-verified** with the fixed setup (seed 42, current ruleset, standard
diversified farm, 365 days); runtime was not re-probed.

---

## W-01 - Species loss share is only a quality floor; harvest weed settlement is skipped

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/agronomy.ts:1053-1069`
  (`Math.max(floor, pestQuality(pressure))`), `src/farmbench/engine/pests.ts:287-293`
  (`pestQualityFloor`), `src/farmbench/engine/crop-completion-harvest.ts:1245-1253`
  (`pestValueFactor` guard skips when `diseasePressure <= 0`).
- **Why it matters:** waterhemp's published 0.3 max loss never scales with
  pressure; it only sets the lowest quality the generic pressure read can
  reach. At harvest the profile-specific value factor is skipped for a weed
  whenever the harvest branch produced no disease pressure, so the weed
  profile's own economics are not booked on the lot.
- **Exact fix:** derive a persisted weed pressure for the field and pass it to
  `pestSettlementEconomics` in the harvest settlement for weed profiles
  (instead of reusing `diseasePressure`), or remove the `kind === 'disease'`
  guard and use the correct guild's pressure per profile kind.
- **Positive regression scenario:** corn field with high waterhemp pressure and
  no disease; harvest; assert `pestValueFactor < 1` and that it reflects the
  waterhemp band, not 1.
- **Negative regression scenario:** corn field with zero weed pressure; assert
  `pestValueFactor === 1` and the lot value equals the no-pest baseline.

---

## W-02 - Weed pass can be billed at a non-weed profile's price

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/agronomy.ts:788-808`
  (`settledProfileId` from `cropQuality.settledPestProfileId`, then
  `pestTreatmentChargeCents(profile, acres)`), written at
  `src/farmbench/engine/agronomy.ts:2059-2072`.
- **Why it matters:** `settledPestProfileId` is the max-pressure profile of the
  field, which on corn can be `corn_rootworm` (2,600¢) or `gray_leaf_spot`
  (3,000¢) even when the completed order is a herbicide pass. The waterhemp
  control cost (1,800¢) is only charged when waterhemp happened to win the
  Night selection, so the ledger price is order-independent of the tool used.
- **Exact fix:** in `weedCompletionCharges`, resolve the profile by the order's
  guild first (herbicide/mechanical weed -> a weed profile for the crop), and
  fall back to `settledPestProfileId` only when the guild matches.
- **Positive regression scenario:** complete a herbicide weed order on corn
  while gray leaf spot has the highest pressure; assert the debit is
  `1_800 * acres` (waterhemp), not `3_000 * acres`.
- **Negative regression scenario:** complete a fungicide spray order; assert it
  is not charged through the weed settlement path and no double debit occurs.

---

## W-03 - Scout focus is lost, so a weed read can raise an insect alert

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:665-677`
  (`pestObservationAlerts` passes one scalar for all guilds; no `focus`),
  `src/farmbench/tools/registry/field-work.ts:898-921` (entry stores `focus`
  and only the max pressure).
- **Why it matters:** on corn, equal components choose `corn_rootworm` by
  insertion order, so an agent that scouted weeds receives a corn rootworm
  threshold alert naming the wrong pest and the wrong enabling decision. This
  is material agent friction and can trigger a wrong spray.
- **Exact fix:** store the resolved `profileId`/guild on the scouting entry (the
  treatment block already has `profileId`) and have `pestObservationAlerts`
  use it, rather than re-deriving from an all-guild scalar.
- **Positive regression scenario:** scout a corn field with only weed pressure;
  assert the alert (if any) names waterhemp and `spray_field`, not
  corn_rootworm.
- **Negative regression scenario:** scout with a genuine insect pressure;
  assert the corn rootworm alert still fires unchanged.

---

## W-04 - Dead weed-charge helpers

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:295-302`
  (`weedSpeciesTreatmentChargeCents`), `src/farmbench/engine/application-constraints.ts:1600-1610`
  (`weedChargeMemo`, `ledgerRecordsWeedCharge`).
- **Why it matters:** these are exported "new" symbols with no production
  caller; the live path uses `weedChargeOrderTag`/`ledgerRecordsWeedOrder`
  (`agronomy.ts:734-746`). Two parallel charge-identity schemes invite a future
  double-charge or a missed dedupe.
- **Exact fix:** delete the unused helpers, or migrate the live settlement to
  them and delete the duplicate scheme.
- **Positive regression scenario:** grep for each helper; assert exactly one
  live charge-identity implementation is referenced by settlement.
- **Negative regression scenario:** replay a completed weed order; assert the
  ledger contains exactly one posting for it.

---

## W-05 - `diseaseInfectionPressure` premise does not apply to a weed

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:876-879` (throws for
  non-disease profiles); `src/farmbench/engine/pests.ts:832-863`
  (`pestWeatherGrowthFactor` omits wetness for non-disease).
- **Why it matters:** the audit prompt asks whether `diseaseInfectionPressure`
  produces waterhemp pressure; it cannot by type. An auditor may misread the
  throw as a defect rather than a category mismatch.
- **Exact fix:** document in the waterhemp profile/README that weed pressure is
  `advancePestPressure` + `pestWeatherGrowthFactor` (thermal only), and keep the
  disease helper disease-only.
- **Positive regression scenario:** call `diseaseInfectionPressure` with a
  disease profile; assert a finite 0..1 value.
- **Negative regression scenario:** call it with `waterhemp`; assert the
  documented `TypeError` (not a silent zero).
