# Findings and fixes - postharvest DON mycotoxin sample grade

Ranked by severity. Runtime was **not re-probed**; every finding is source-verified.

Counts: Critical 0 / High 1 / Medium 1 / Low 1.

---

## MYC-01 - Mycotoxin index composed at a hardcoded 20 C and without the handling profile

- **Severity:** High
- **Evidence class:** source-verified
- **File / symbol:**
  - `src/farmbench/engine/observe-views.ts:805-815` (sales slice; literal `20`, no profile)
  - `src/farmbench/engine/observe-views-slices.ts:316-321` (lot storage risk; literal `20`, no profile)
  - `src/farmbench/tools/registry/market-channels.ts:135-143` (`directSaleEffectiveGrade`; literal `20`, no profile)
- **Why:** settlement's authoritative index reads the lot's real bin temperature and handling profile - `ownMycotoxinRiskIndexForCoStorage` calls `mycotoxinRiskIndex(moisture, lotBinTemperatureC(lot), hours, { profile, donRiskPct })` (`drying.ts:1140-1160`) - and `effectiveGradeForLot` grades from that. The readouts/outlets above instead use a fixed 20 C. A cool-bin lot (e.g. 5 C) is shown *more* at risk than it is, and a hot-bin lot (e.g. 35 C) is shown *less* at risk, so the agent can make the wrong dry/isolate/sell decision while the underlying grade is computed differently. The readout also omits the crop's profile coefficient, so the same moisture/temperature/hours can differ from settlement.
- **Exact fix:** replace the literal with `lotBinTemperatureC(lot)` (or the stored `lot.grainTemperatureC` when present) and pass the lot's handling profile: `{ profile: handlingProfile ?? null, donRiskPct: lot.donRiskPct }`. Reuse `ownMycotoxinRiskIndexForCoStorage(lot)` where the full lot is available so there is one composition authority.
- **Regression scenario - positive:** a lot stored at 5 C with moisture 16% and 100 wet hours must show a strictly lower index than the same lot at 20 C after the fix, and it must equal the value settlement uses.
- **Regression scenario - negative:** a lot at exactly 20 C with no profile must produce the identical value as before.

---

## MYC-02 - Logistics risk read omits field DON and profile, contradicting the effective grade beside it

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/logistics.ts:1673-1678` (`mycotoxinRiskIndex(moisturePct ?? 14, 20, wetHoldingHours)`), compared with `:1693` (`effectiveGradeForLot(lot)`).
- **Why:** the same settlement block computes `suspect` from a bare 20 C index with neither the handling profile nor `donRiskPct`, then computes `effectiveGrade` from `effectiveGradeForLot`, which *does* fold field DON and the profile. A lot with high field DON can be reported not-suspect while its grade is `sample`, so the inspection recommendation and the reported `mycotoxinRisk` (`:2074-2076`) disagree with the grade that actually settles.
- **Exact fix:** use `effectiveGradeForLot(lot)` as the single source for `suspect` (e.g. `suspect = effectiveGrade === 'sample'`), or call `ownMycotoxinRiskIndexForCoStorage(lot)` for the reported number. Do not recompute at 20 C.
- **Regression scenario - positive:** a lot with `donRiskPct = 60` and cool dry storage must be flagged suspect and settle `sample` consistently after the fix.
- **Regression scenario - negative:** a clean cool dry lot must remain not-suspect and keep its grade.

---

## MYC-03 - Three different neutral temperatures for a missing grain reading

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `20` at `observe-views.ts:811`, `observe-views-slices.ts:318`, `market-channels.ts:139`, `logistics.ts:1675`; `25` at `drying.ts:1353`; `lot.grainTemperatureC ?? 25` at `observe-views-slices.ts:117,169`.
- **Why:** when a lot has no recorded grain temperature the code assumes 20 C in some readers and 25 C in others. The same lot therefore reports two different mycotoxin indices depending on which view is opened, with no disclosure of the assumption.
- **Exact fix:** export one `DEFAULT_GRAIN_TEMPERATURE_C` constant (pick the calibrated neutral, 20 C or 25 C, once) from `drying.ts` and use it at every fallback; include `assumedTemperatureC: true` in the row when the fallback fired.
- **Regression scenario - positive:** a lot with `grainTemperatureC` undefined must report the same index in `get_observation` and `get_storage_status` after the fix.
- **Regression scenario - negative:** a lot with an explicit reading must be unaffected.
