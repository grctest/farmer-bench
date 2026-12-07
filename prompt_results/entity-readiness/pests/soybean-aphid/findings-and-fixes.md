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

## SA-L1 (Low) — Degree-day band advisory-only
- **Evidence:** source-verified. `pests.ts:905-923`, `:1062-1108`. Documented V-03 caveat.
- **Fix:** none required beyond advisory labelling.
- **Positive regression:** forecast alert still fires.
- **Negative regression:** removing the band leaves lot values unchanged.

## SA-L2 (Low) — Threshold alert collapses guilds to one scalar
- **Evidence:** source-verified. `pests.ts:667-677`.
- **Fix:** persist guild components and feed them to `profileForCropState`.
- **Positive regression:** a disease-dominant read alerts `white_mould`.
- **Negative regression:** an insect-dominant read still alerts `soybean_aphid`.

## SA-L3 (Low) — `projectResistanceTrajectory` has no production caller
- **Evidence:** source-verified. `pests.ts:1192-1227`.
- **Fix:** document as advisory or wire into a resistance advisory tool.
- **Positive regression:** advisory trajectory prints.
- **Negative regression:** removing it leaves `fieldMoaResistance` unchanged.

## SA-L4 (Low) — Treatment cost advisory, not charged per acre
- **Evidence:** source-verified. `pests.ts:304-312`, `:963-1019`.
- **Why:** 2,200¢/acre drives threshold math; the ledger charges product lot,
  machine and labour instead.
- **Fix:** post an application-fee line or document the inventory cost authority.
- **Positive regression:** completed spray debits product lot; advisory benefit
  reconciles within the fee.
- **Negative regression:** below-threshold spray refused, no charge posts.
