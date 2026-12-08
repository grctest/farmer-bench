# Findings and fixes - feedlot finishing farmer

Ranked. No Critical or High findings remain in current source.

## Counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

---

## F103-N1 - Medium - source-verified

- File/symbol: `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth` (line 682) vs `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` (line 194).
- Why: the live gain step is capped only by `dailyGainCeilingKg * 0.25 * feedShare * epdMultiplier`. `feedConversionAtWeight` is used exclusively in readouts (`markets.ts:1550`, `animal-care.ts:1391`, `livestock-depth.ts:621`). A feedlot with a 6:1 FCR therefore gains exactly as fast as one with a 2:1 FCR at the same feed share, so the advertised "FCR drives liveweight" behaviour is observational only.
- Exact fix: fold FCR into the gain step, e.g. scale the per-tick gain by `referenceFcr / feedConversionAtWeight(speciesId, weightKg)` (or compute consumed feed kg and divide by FCR), keeping `dailyGainCeilingKg` as the hard cap.
- Positive regression scenario: two feedlot herds, same head/weight/feedShare, one forced to a high-FCR curve -> the high-FCR herd must end the run lighter (lower sale weight), not just show a higher FCR readout.
- Negative regression scenario: equal-FCR herds must end with identical weights, and gain must never exceed `dailyGainCeilingKg * 0.25`.
- Re-verified: `src/farmbench/engine/livestock-cohorts.ts:679-687` (gain does not read FCR) and `src/farmbench/engine/livestock-growth.ts:194-205`. Citation corrected: the third readout is `src/farmbench/tools/livestock/registry-livestock-depth.ts:621` (not `src/farmbench/engine/livestock-depth.ts:621`), alongside `markets.ts:1550` and `animal-care.ts:1391` (source-verified).
- Fix assessment: Valid as written.

---

## F103-N2 - Low - source-verified

- File/symbol: `src/farmbench/engine/livestock-growth.ts#weanedHeadPremiumCents` (line 326), `src/farmbench/engine/livestock-value.ts#weanedHerdNavCents` (line 278).
- Why: `weanedHeadPremiumCents` pays `weanWeightKg * head * 20` for any species with a growth curve, including feedlot (250 kg premium). The only thing stopping feedlot from collecting it is the weaning tool guard (`registry-livestock-followups.ts:1427-1438`). `weanedHead` is persisted state, so a restore/migration/legacy snapshot with `weanedHead > 0` on a feedlot herd would mint NAV and a sale premium. The guard should live at the valuation authority, not only the writer.
- Exact fix: in `weanedHeadPremiumCents`, return 0 when `weanedSaleProductId(speciesId) === null` (feedlot maps to null), or make `liveWeanedHead` return 0 for non-weanable species.
- Positive regression scenario: feedlot herd with `weanedHead = 10` -> premium 0 and NAV equals `valueCents`; beef_cow_calf with `weanedHead = 10` -> premium still paid.
- Negative regression scenario: normal beef/dairy weaned head premium unchanged.
- Re-verified: `src/farmbench/engine/livestock-growth.ts:326-333`,
  `src/farmbench/engine/livestock-value.ts:278-291`,
  `src/farmbench/engine/livestock-growth.ts:242-254` (`weanedSaleProductId`
  returns null for feedlot) (source-verified).
- Fix assessment: Valid as written.

---

## F103-N3 - Low - source-verified

- File/symbol: `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth` (lines 681-686).
- Why: gain is `min(..., headroom)` and floored at 0, where `headroom = weightAtAgeKg(ageDays) - weightKg`. An animal already above its age curve (or at market weight) can never gain, and a starving animal never loses weight. This hides the cost of a poor ration (slow-down only, no loss) and can strand an over-weight persisted animal.
- Exact fix: allow a bounded negative gain under `feedShare` starvation, and base headroom on the market ceiling rather than the exact age curve (or document the hold behaviour in the tool output).
- Positive regression scenario: a herd fed at `feedShare = 0.2` for a season ends lighter than one at `feedShare = 1`.
- Negative regression scenario: a well-fed herd still reaches market weight and never exceeds `marketWeightKg`.
- Re-verified: `src/farmbench/engine/livestock-cohorts.ts:677-687` (source-verified; `headroom` is the age-curve gap and gain is floored at 0).
- Fix assessment: Valid as written.

## Enhancement pass summary

- F103-N1 - Corrected: substance confirmed, readout path corrected to
  `registry-livestock-depth.ts:621`; still Medium.
- F103-N2 - Confirmed Low (source-verified).
- F103-N3 - Confirmed Low (source-verified).
- Prior High F103-01 (`breedable('feedlot') === 'cow'`) - Invalidated: both
  `breedable` and `breedingSpeciesForHerd` return null for feedlot, with
  `FEEDLOT_NOT_BREEDABLE` guards; not re-reported as open.
- Prior Wave-1 feeder defaults and single sale gate - Confirmed resolved
  (`registry-livestock-sales.ts:1827-1848`,
  `livestock-sale-gate.ts#livestockSaleGate`).
- New findings: none.
- Not re-checked: 365-day finishing economics, the full cash-posting tail of
  `sellLivestockProduct` (runtime not re-probed).
