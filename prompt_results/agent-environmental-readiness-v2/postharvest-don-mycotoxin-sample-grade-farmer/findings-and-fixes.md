# Findings and fixes - postharvest DON mycotoxin sample grade

Ranked by severity. Runtime was **not re-probed**; every finding is source-verified.

Counts: Critical 0 / High 1 / Medium 2 / Low 1 (5 findings after the enhancement pass; original counts were Critical 0 / High 1 / Medium 1 / Low 1).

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
- **Re-verified:** the three cited sites still pass literal `20` and no profile (`observe-views.ts:809-814`,
  `observe-views-slices.ts:318-320`, `market-channels.ts:137-142`); the settlement authority
  `ownMycotoxinRiskIndexForCoStorage` uses `lotBinTemperatureC(lot)` and the catalog profile
  (`drying.ts:1144-1159`) and feeds `effectiveGradeForLot` (`drying.ts:1055-1063`) (source-verified).

---

## MYC-02 - Logistics risk read omits field DON and profile, contradicting the effective grade beside it

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/logistics.ts:1673-1678` (`mycotoxinRiskIndex(moisturePct ?? 14, 20, wetHoldingHours)`), compared with `:1693` (`effectiveGradeForLot(lot)`).
- **Why:** the same settlement block computes `suspect` from a bare 20 C index with neither the handling profile nor `donRiskPct`, then computes `effectiveGrade` from `effectiveGradeForLot`, which *does* fold field DON and the profile. A lot with high field DON can be reported not-suspect while its grade is `sample`, so the inspection recommendation and the reported `mycotoxinRisk` (`:2074-2076`) disagree with the grade that actually settles.
- **Exact fix:** use `effectiveGradeForLot(lot)` as the single source for `suspect` (e.g. `suspect = effectiveGrade === 'sample'`), or call `ownMycotoxinRiskIndexForCoStorage(lot)` for the reported number. Do not recompute at 20 C.
- **Regression scenario - positive:** a lot with `donRiskPct = 60` and cool dry storage must be flagged suspect and settle `sample` consistently after the fix.
- **Regression scenario - negative:** a clean cool dry lot must remain not-suspect and keep its grade.
- **Re-verified:** `mycotoxinRiskIndex(moisturePct ?? 14, 20, lot.wetHoldingHours ?? 0)` without context at
  `logistics.ts:1673-1678`, `suspect` at `:1678`, `effectiveGradeForLot(lot)` at `:1693`, and the
  reported `mycotoxinRisk`/`mycotoxinSuspect` at `:2074-2076` (source-verified).

---

## MYC-03 - Three different neutral temperatures for a missing grain reading

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `20` at `observe-views.ts:811`, `observe-views-slices.ts:318`, `market-channels.ts:139`, `logistics.ts:1675`; `25` at `drying.ts:1353`; `lot.grainTemperatureC ?? 25` at `observe-views-slices.ts:117,169`.
- **Why:** when a lot has no recorded grain temperature the code assumes 20 C in some readers and 25 C in others. The same lot therefore reports two different mycotoxin indices depending on which view is opened, with no disclosure of the assumption.
- **Exact fix:** export one `DEFAULT_GRAIN_TEMPERATURE_C` constant (pick the calibrated neutral, 20 C or 25 C, once) from `drying.ts` and use it at every fallback; include `assumedTemperatureC: true` in the row when the fallback fired.
- **Regression scenario - positive:** a lot with `grainTemperatureC` undefined must report the same index in `get_observation` and `get_storage_status` after the fix.
- **Regression scenario - negative:** a lot with an explicit reading must be unaffected.
- **Re-verified:** all cited fallbacks exist as described - `20` at `observe-views.ts:811`,
  `observe-views-slices.ts:318`, `market-channels.ts:139`, `logistics.ts:1675`; `25` default at
  `drying.ts:1353`; `lot.grainTemperatureC ?? 25` at `observe-views-slices.ts:117,169`
  (source-verified).

## New findings (enhancement pass)

## NEW-01 · Medium · `grainStorageRiskReadout` omits the handling profile and field DON, so the storage view can disagree with the grade gate beside it

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/drying.ts#grainStorageRiskReadout:1366-1369`;
  callers `src/farmbench/engine/observe-views-slices.ts:116-118` and `:167-170`.
- **Why:** the readout calls `mycotoxinRiskIndex(moisturePct, grainTemperatureC, hours)` with no
  context, so it drops both the catalog mould coefficient and `donRiskPct`. The storage view's
  `sampleGradeSuspected` flag is derived from that partial index, while `effectiveGradeForLot`
  (same view's sale path, and the gate itself) folds DON and the profile. A high-DON lot can show
  a low storage risk and `sampleGradeSuspected: false` while its effective grade is `sample` -
  the same fragmented composition authority as MYC-01/MYC-02 but at a site those findings do not
  list. The readout also accepts only a `Pick` without `donRiskPct`, so the caller cannot supply
  it today.
- **Exact fix:** widen the input to include `donRiskPct` (and the profile inputs already used by
  `ownMycotoxinRiskIndexForCoStorage`) and compute through
  `ownMycotoxinRiskIndexForCoStorage(lot)` when the full lot is available, falling back to the
  current curve only for non-lot diagnostics.
- **Regression scenario - positive:** a lot with `donRiskPct = 60` reports a higher storage risk
  index and `sampleGradeSuspected: true` after the fix, matching `effectiveGradeForLot`.
- **Regression scenario - negative:** a clean lot with an explicit temperature keeps its current
  index, and a produce lot still returns no grain risk.

## Enhancement pass summary

- **Confirmed (3):** MYC-01, MYC-02, MYC-03.
- **Corrected (0).**
- **Invalidated (0).**
- **New (1):** NEW-01.
- Counts: confirmed/corrected/invalidated/new = 3/0/0/1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| MYC-01 | High | DUPLICATE | `prompt_results/agent-sales-readiness-v2/15-mycotoxin-phi-downgrade-farmer#F15-3` - same fragmented mycotoxin composition (also `consequences/cross-system/05-storage-cold-chain-and-quality-cascade#F-01` and `#NEW-01`); sites still pass literal 20 and no profile (`observe-views.ts:809-814`, `observe-views-slices.ts:318-320`, `market-channels.ts:137-142`). |
| MYC-02 | Medium | OPEN | `logistics.ts:1673-1678` still computes `suspect` from a 20 C index with no profile or `donRiskPct`, while `:1693` grades the same lot via `effectiveGradeForLot`; no canonical duplicate found. |
| MYC-03 | Low | OPEN | Fallbacks still disagree: 20 C at `observe-views.ts:811`, `observe-views-slices.ts:318`, `market-channels.ts:139`, `logistics.ts:1675`; 25 C at `drying.ts:1372` and `observe-views-slices.ts:117,169`. |
| NEW-01 | Medium | DUPLICATE | `prompt_results/consequences/cross-system/05-storage-cold-chain-and-quality-cascade#F-01` - same `grainStorageRiskReadout` omission of profile/DON (`drying.ts:1385-1388`, `sampleGradeSuspected` at `:1431`). |

Counts: 4 dispositioned - 0 fixed, 2 duplicate, 0 by-design, 0 deferred, 2 open, 0 needs-runtime.
<!-- closure-pass:end -->
