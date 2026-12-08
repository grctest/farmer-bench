# Findings and fixes: soybean_aphid

Ranking: Critical / High / Medium / Low. Counts: Critical 0, High 0, Medium 1, Low 4.

## SA-M1 (Medium) — Aphid harvest settlement is priced by disease pressure

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1234-1256`,
  `:1280-1295`.
- **Why it matters:** the settlement profile is recovered from
  `settledPestProfileId` (stamped at `agronomy.ts:2071`) while the pressure
  passed to `pestSettledValueFactor` is `diseasePressure` (white-mould infection
  on soybean). The aphid loss band (maxLoss 0.2, efficacy 0.8) is therefore
  driven by an unrelated disease signal, and `pestEconomics` metadata is
  mis-attributed. The claimed "V-05 resolved" is only true when the persisted
  profile is a disease.
- **Exact fix:** persist per-guild pressure with the profile
  (`cropQuality.settledPestPressure`) and use it here, or gate the branch to
  `settlementProfile.kind === 'insect'` with a persisted insect pressure.
- **Positive regression:** soybean field, seed 42, threshold scout + aphid
  pressure; assert `pestEconomics.profileId === 'soybean_aphid'` and
  `pestEconomics.pressure` equals persisted aphid pressure, not white-mould
  infection pressure.
- **Negative regression:** high white-mould wetness with no aphid history;
  assert no aphid band is priced.
- **Re-verified (enhancement pass):** `src/farmbench/engine/crop-completion-harvest.ts:1235-1253`
  still resolves `settlementProfile` from `settledPestProfileId`
  (`src/farmbench/engine/agronomy.ts:2059-2073`) but passes `diseasePressure`
  to `pestSettledValueFactor`; `:1280-1289` prices `pestEconomics` from the same
  pressure. The guard returns 1 for `settlementProfile.kind === 'disease'`, so
  only non-disease settled profiles (insects/weeds) are mis-priced. The same
  pressure/profile mismatch is independently reported as P-01 (potato) and
  W-01 (waterhemp); one shared persisted per-guild pressure field should serve
  all three. (source-verified)

## SA-L1 (Low) — Degree-day band advisory-only
- **Evidence:** source-verified. `pests.ts:905-923`, `:1062-1108`. Documented V-03 caveat.
- **Fix:** none required beyond advisory labelling.
- **Positive regression:** forecast alert still fires.
- **Negative regression:** removing the band leaves lot values unchanged.
- **Re-verified (enhancement pass):** `pestDegreeDayPressure` is still called
  only from `observe-alerts.ts:1930` and `field-work-advisory.ts:232`, and
  `pestDailyGrowth` (`pests.ts:1062`) still has no caller. (source-verified)

## SA-L2 (Low) — Threshold alert collapses guilds to one scalar
- **Evidence:** source-verified. `pests.ts:667-677`.
- **Fix:** persist guild components and feed them to `profileForCropState`.
- **Positive regression:** a disease-dominant read alerts `white_mould`.
- **Negative regression:** an insect-dominant read still alerts `soybean_aphid`.
- **Re-verified (enhancement pass):** `pests.ts:655-677` still passes one
  `pressure` scalar for weeds/insects/disease and still ignores the entry
  `focus`; see NEW-01 for the cross-focus consequence. (source-verified)

## SA-L3 (Low) — `projectResistanceTrajectory` has no production caller
- **Evidence:** source-verified. `pests.ts:1192-1227`.
- **Fix:** document as advisory or wire into a resistance advisory tool.
- **Positive regression:** advisory trajectory prints.
- **Negative regression:** removing it leaves `fieldMoaResistance` unchanged.
- **Re-verified (enhancement pass):** still no caller outside its declaration;
  `fieldMoaResistance` consumes `resistanceFactorAfterSpray` directly
  (`agronomy.ts:617-726`). (source-verified)

## SA-L4 (Low) — Treatment cost advisory, not charged per acre
- **Evidence:** source-verified. `pests.ts:304-312`, `:963-1019`.
- **Why:** 2,200¢/acre drives threshold math; the ledger charges product lot,
  machine and labour instead.
- **Fix:** post an application-fee line or document the inventory cost authority.
- **Positive regression:** completed spray debits product lot; advisory benefit
  reconciles within the fee.
- **Negative regression:** below-threshold spray refused, no charge posts.
- **Re-verified (enhancement pass):** `weedCompletionCharges`
  (`agronomy.ts:770-812`) now prices a settled profile for *weed* orders only; a
  soybean `spray` order is still never charged the profile cost. Collides with
  P-02 (potato) and W-02 (waterhemp) - one shared treatment-charge resolver is
  needed. (source-verified)

## NEW-01 (Medium) — Pest threshold alert consumes non-pest scouting reads

- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/pests.ts:655-677` (`pestObservationAlerts`
  takes `latest` from any history entry and computes
  `pestScoutingAccumulatedPressure(history)` with no focus filter);
  `src/farmbench/tools/registry/info-records.ts:54-85` (paid visits record a
  `pressure` for `nutrient`, `moisture` and `stand` foci, not only pest/weed);
  `src/farmbench/tools/registry/field-work.ts:898-922` (free walks record
  pest/weed).
- **Why it matters:** a paid nutrient scout with `nitrateNitrogenKgHa = 60`
  records pressure 0.5. Within the 7-day window `pestObservationAlerts` can
  then select `soybean_aphid` (first soybean profile) and raise a `spray_field`
  alert even though no pest was observed - the agent is told to spray from a
  fertility read. The spray gate's `matchingScout`
  (`src/farmbench/tools/registry/field-work-resistance.ts:128-147`) filters on
  the recorded focus, so the booking itself is still refused without a fresh
  pest scout: this is material friction and a false signal, not a direct wrong
  debit.
- **Exact fix:** filter `history` to `entry.focus === 'pest' ||
  entry.focus === 'weed' || entry.focus === undefined` (legacy) before
  computing `latest`/`pressure`, and prefer the entry's recorded
  `treatment.profileId` when present (the SA-L2 fix).
- **Positive regression scenario:** soybean field with only a nutrient
  scouting entry at pressure 0.5; assert no pest threshold alert is emitted.
  Add a pest-focus entry at the same pressure; assert the aphid alert fires.
- **Negative regression scenario:** a pest-focus entry below threshold still
  emits no alert, and a weed-focus entry on soybean still resolves the weed
  guild rather than an insect.

---

## Enhancement pass summary

| ID | Disposition | Severity |
|---|---|---|
| SA-M1 | Confirmed | Medium |
| SA-L1 | Confirmed | Low |
| SA-L2 | Confirmed | Low |
| SA-L3 | Confirmed | Low |
| SA-L4 | Confirmed | Low |
| NEW-01 | New | Medium |

Counts: **5 confirmed / 0 corrected / 0 invalidated / 1 new**. All claims
source-verified; runtime was not re-probed (fixed setup: seed 42, current
ruleset, "standard diversified farm", 365 days).
