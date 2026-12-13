# Waterhemp - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior ids are preserved where the independently re-derived finding matches.

---

## W-01 - Species loss share is only a quality floor; harvest weed settlement is skipped or misapplied (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1073-1078` (`max(floor, pestQuality(pressure))`), `src/farmbench/engine/pests.ts:287-293` (`pestQualityFloor`), `src/farmbench/engine/crop-completion-harvest.ts:1242-1250` (`pestValueFactor` is 1 when the settled profile is a disease or `diseasePressure <= 0`; otherwise it applies the profile band to `diseasePressure`).
- **Why it matters:** waterhemp's 0.3 max loss never scales with weed pressure; it is only the lowest value the generic read can reach. At harvest, a persisted waterhemp profile with zero disease pressure books no weed loss, and with positive disease pressure it books the weed band against a disease number. Either way the weed band is not settled against weed truth.
- **Exact fix:** persist per-guild pressure (e.g. `cropQuality.pestPressures` keyed by guild or profile id) where `settledPestProfileId` is written (`agronomy.ts:2020-2034`) and pass the matching guild pressure to `pestSettlementEconomics`; remove the single `diseasePressure` argument from the value-factor guard.
- **Positive regression:** a corn field with high waterhemp pressure and no disease settles `pestValueFactor < 1` from the waterhemp band.
- **Negative regression:** a field with zero weed pressure settles `pestValueFactor === 1`.

---

## W-02 - Weed pass can be billed at a non-weed profile's price (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:797-811` (`settledProfileId` from `cropQuality.settledPestProfileId`, then `pestTreatmentChargeCents(profile, acres)`), stamp written at `agronomy.ts:2020-2034`.
- **Why it matters:** the settled profile is the field's max-pressure profile, so a mechanical weeder pass on a waterhemp-settled field is charged 1,800¢/acre instead of the 800¢ weeder price, and a herbicide pass 1,800 instead of 2,800. Conversely a herbicide pass on a field settled as gray leaf spot is charged 3,000¢/acre. The ledger price is not the tool's price.
- **Exact fix:** resolve the profile by the order's guild first (weed operations -> a weed profile for the crop) and fall back to `settledPestProfileId` only when the guild matches; route every treatment charge through one resolver.
- **Positive regression:** a weeder pass on a waterhemp-settled field debits `800 * acres`.
- **Negative regression:** a fungicide spray is never charged through the weed settlement path.

---

## W-03 - Scout focus is lost, so a weed read can raise an insect alert (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:655-677` (`pestObservationAlerts` re-derives the profile from one scalar and ignores the entry `focus`), `src/farmbench/tools/registry/field-work.ts:915-940` (entry stores `focus` and only the max pressure).
- **Why it matters:** on corn, equal components choose `corn_rootworm` by insertion order, so an agent that scouted weeds gets a corn-rootworm alert with the wrong enabling decision.
- **Exact fix:** store the resolved `profileId`/guild on the scouting entry (the treatment block already carries `profileId`) and have `pestObservationAlerts` use it.
- **Positive regression:** a weed-only corn scout yields a waterhemp alert (or none), never corn rootworm.
- **Negative regression:** a genuine insect scout still raises the corn-rootworm alert.

---

## W-04 - Dead weed-charge helpers (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:295-302` (`weedSpeciesTreatmentChargeCents`), `src/farmbench/engine/application-constraints.ts:1600-1610` (`weedChargeMemo`, `ledgerRecordsWeedCharge`).
- **Why it matters:** exported "new" helpers have no production caller; the live path uses `weedChargeOrderTag`/`ledgerRecordsWeedOrder` (`agronomy.ts:737-766`). Two charge-identity schemes invite a double charge or a missed dedupe. The prompt's implementation note that the ladder is priced by `weedSpeciesTreatmentChargeCents` and stamped with `weedChargeMemo` is contradicted by current source.
- **Exact fix:** delete the unused helpers, or migrate settlement to them and delete the duplicate.
- **Positive regression:** exactly one charge-identity implementation is referenced by settlement.
- **Negative regression:** replaying a completed weed order leaves exactly one posting.

---

## W-05 - `diseaseInfectionPressure` does not apply to a weed (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts:876-879` (throws for non-disease profiles); `pests.ts:845-862` (wetness only for diseases).
- **Why it matters:** the prompt asks whether this helper produces waterhemp pressure; it cannot by type. The throw is a category guard, not a defect.
- **Exact fix:** keep it disease-only and document that weed pressure is `advancePestPressure` + thermal `pestWeatherGrowthFactor`.
- **Positive regression:** a disease profile returns a finite 0..1 value.
- **Negative regression:** `waterhemp` throws the documented `TypeError`, not a silent zero.

---

## W-06 - Species seed-return machinery is dead (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/application-constraints.ts:1741-1789` (`BLOCKING_WEED_SPECIES` includes waterhemp; `weedSeedBaseReturn`, `weedSeedReturnShare`, `weedSeedBankEntryAfterControl`), vs the live seedbank `src/farmbench/engine/soil.ts:1249-1266` (`advanceWeedSeedbank`, generic growth/control) and its callers.
- **Why it matters:** waterhemp is declared a blocking weed with ~3x the seed return of a cosmetic weed, but nothing calls the species-aware chain; the live seedbank treats every species identically. The declared species behaviour is not implemented.
- **Exact fix:** pass a species id into `advanceWeedSeedbank` (or call `weedSeedBankEntryAfterControl` at escape/control events) so blocking species bank faster.
- **Positive regression:** a waterhemp escape raises the seedbank more than a cosmetic species escape.
- **Negative regression:** a controlled pass lowers the seedbank as today.

---

## W-07 - Waterhemp pressure is independent of the weed seedbank (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:863-971` (`pestPressureComponents` never reads `weedSeedbank`), caller `:1625-1634`, penalty `:1032`.
- **Why it matters:** a heavily infested field and a clean field have identical waterhemp pressure; density enters only as a flat `0.2 * seedbank` quality penalty, so scouting cannot reveal a worse infestation through the profile model and the seedbank's feedback into future pressure is absent.
- **Exact fix:** pass `field.weedSeedbank` into `pestPressureComponents` for weed profiles and scale the weed pressure by it (bounded, documented).
- **Positive regression:** doubling the seedbank raises the waterhemp pressure read.
- **Negative regression:** zero seedbank leaves the pressure at its baseline.

---

## Summary

| Finding | Severity |
|---|---|
| W-01 | Medium |
| W-02 | Medium |
| W-03 | Medium |
| W-04 | Low |
| W-05 | Low |
| W-06 | Medium |
| W-07 | Medium |

Counts: 0 Critical, 0 High, 5 Medium, 2 Low. Runtime was not re-probed.
