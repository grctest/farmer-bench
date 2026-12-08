# Findings and fixes — high-input premium flower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 3 · Low 3 (original). Enhanced counts: Critical 0 · High 0 · Medium 3 · Low 4 (HI-02 re-graded Medium -> Low, NEW-01 added).

---

## HI-01 (Medium, source-verified) — Protected cultivation and greenhouse climate are not flower-aware
- **File/symbol:** `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC`, `#advanceProtectedNight`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `#advanceGreenhouseNight`.
- **Why:** neither module imports or branches on flower identity (`grep` for flower in these files returns nothing but a generic `@lat` comment and a crop-agnostic forecast note). A premium flower climate (high RH for vase life, cool bloom, botrytis pressure) is weighted like any field crop, so paid climate tuning does not reach flower grade distinctly.
- **Exact fix:** add a flower branch in `greenhouseDiseaseFactor` and `protectedYieldFactor` keyed off `isFlowerCropId`, using flower-specific humidity/temperature bands from `flower-quality.ts`.
- **Positive regression:** a vented cool humid house keeps a flower stand's grade higher than an unvented hot one.
- **Negative regression:** a grain crop's protected factor is unchanged.
- **Re-verified:** `grep -i flower` over `src/farmbench/engine/protected-cultivation.ts` and `src/farmbench/engine/greenhouse-climate.ts` returns only a `@lat` comment (`protected-cultivation.ts:15`) and a generic crop/degree-hours comment (`greenhouse-climate.ts:258`); no flower import or branch (source-verified).
- **Fix assessment:** Valid as written, but keep the flower branch behind `isFlowerCropId` so the shared `protectedYieldFactor`/`greenhouseDiseaseFactor` results for non-flower crops are bit-identical. No cross-report collision known.

## HI-02 (Medium -> Low, source-verified) — Florist programme rides bushel-named specialty machinery
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts:1010-1038` (`premiumCentsPerBu: 18`, `unit: FLOWER_SALE_UNIT`), consumer `#specialtyProgrammePremiumCentsPerBu`.
- **Why:** the florist contract is bunch-denominated but its premium is stored and read as per-bushel; the generic settlement path does not unit-type the premium, so a future reader can scale it by bushels.
- **Exact fix:** introduce `premiumCentsPerUnit` with a `unit` discriminator and make `specialtyProgrammePremiumCentsPerBu` return 0 for bunch programmes, or convert explicitly by `unit`.
- **Positive regression:** florist settlement pays 18c/bunch exactly once.
- **Negative regression:** a legacy bushel programme pays its per-bushel premium unchanged.
- **Re-verified (corrected):** The naming mismatch is real (`premiumCentsPerBu: 18` at `specialty-contracts.ts:1020`, reader `:1055-1065`), but there is no current mispayment: flower lots settle in bunches (`markets-specialty.ts:1099-1121` enforces `FLOWER_SALE_UNIT`), `quantity` is bunch-denominated, and the premium is multiplied by that quantity (`markets-specialty.ts:1352-1377`). The only scaling hazard is the per-bushel `MAX_IP_PREMIUM_CENTS_PER_BU = 500` cap (`market-sale-paths.ts:715`), which happens not to bind at 18c. Re-graded Medium -> Low: a latent unit-typing/naming defect, not a live money bug (source-verified).
- **Fix assessment:** Valid as a rename/type cleanup (`premiumCentsPerUnit` plus `unit`); it is not a settlement fix and should not change the paid cents. Ensure legacy bushel programmes keep their exact premium.

## HI-03 (Medium, source-verified) — No flower-specific pollination seam or contract
- **File/symbol:** `src/farmbench/engine/bees.ts` (`CROP_POLLINATION:641-646`, `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`).
- **Why:** HI-05 is resolved (flower ids are mapped and hives change yield), but the only seam is the generic apiary factors over a flowering stage; there is no flower-specific pollination contract or bloom-coverage gate, so a premium "pollination for bloom grade" workflow is generic at best.
- **Exact fix:** add a flower bloom-coverage term (bloom count from `evaluateFlowerQuality`) to `pollinationFactor` and a flower-scoped hive-siting advisory.
- **Positive regression:** a hive placed at bloom raises flower grade/bloom count.
- **Negative regression:** a hive outside the bloom window does not.
- **Re-verified:** `CROP_POLLINATION` maps `cut_flowers` and `sunflower_flowers` (`bees.ts:645-646`); `pollinationFactor` (`bees.ts:690-715`) applies only the generic hive-coverage x forage-weather term and has no bloom-count or grade input; `bloomSprayHiveRisk` (`:665-675`) is advisory only (source-verified).
- **Fix assessment:** Valid as written. `pollinationFactor` is shared by every pollinated crop, so a flower-only bloom-coverage term must branch on the crop id; changing the shared formula would rebalance pumpkin, canola, apple and others. No cross-report collision known.

## HI-04 (Low, source-verified) — No separate flower NAV line
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `scoring.ts#computeDetailedNav` (the actual slice builder is `scoring.ts:1647` plus `zone-observability.ts`).
- **Why:** cooler, structure and held bunches fold into generic slices; payback cannot be isolated.
- **Exact fix:** add a flowers slice keyed off `isFlowerLot` plus a cooler tag.
- **Positive regression:** held bunches appear once in the flowers slice.
- **Negative regression:** grain does not.
- **Re-verified:** `nav.ts#detailedNavSync:78-80` only delegates to `computeDetailedNav`; `grep -i flower` over `scoring.ts` finds no flower/bunch slice (only `zone-observability.ts` uses `isFlowerLot` for FLOWER_CUT_STATUS alerts at `:612-640`) (source-verified).
- **Fix assessment:** Valid but the fix target is `scoring.ts#computeDetailedNav`/`zone-observability.ts`, not `nav.ts`. Because NAV is reconciled to the total, a new slice must not change `computeNav().total`; it should only partition an existing bucket.

## HI-05 (Low, source-verified; stale symbol) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `src/farmbench/tools/registry/storage.ts#holdFlowers:1283-1372` (originally cited as `storage.ts:1348-1390`, which no longer exists); consumer `src/farmbench/engine/crop-quality.ts:1259-1268`.
- **Why:** Night re-derives the mode from cooler condition; the persisted record cannot state it.
- **Exact fix:** persist `holdingMode` and prefer it in `advanceFlowerQuality`.
- **Positive regression:** readout reports the actual mode.
- **Negative regression:** a failed cooler still downgrades.
- **Re-verified:** `holdFlowers` persists `storageStructureId`, `holdingTempC`, `holdingRhPct` and storage dates (`storage.ts:1348-1372`) but no `holdingMode`; `advanceFlowerQuality` accepts `holdingMode` and falls back to temperature/RH presence (`flower-quality.ts:136-169`) (source-verified).
- **Fix assessment:** Needs improvement. The mode is fully derivable from the linked cooler's `condition`, so persisting it at hold time duplicates state; a better fix is to persist the cooler snapshot actually used for decay (or read the linked cooler consistently) and expose it in the readout. The "failed cooler still downgrades" negative test already holds via `crop-quality.ts:1259-1264`.

## HI-06 (Low, source-verified) — Cut labour fallback charges cash
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1605-1626`; reason source `src/farmbench/engine/labor.ts#postFlowerCutLabour:233-271`.
- **Why:** missing worker/PPE/shift cap still posts a labor/cash line.
- **Exact fix:** queue/reject with enabling tool.
- **Positive regression:** no worker → queued, no charge.
- **Negative regression:** employed worker → one line.
- **Re-verified:** when `postFlowerCutLabour` returns no posting (no employed worker, no PPE, no cut rate or shift cap exceeded; `labor.ts:249-271`), `crop-completion.ts:1605-1626` still posts `labor` debit / `cash` credit from `cutLabourCents` and the harvest proceeds. No reason or enabling tool is returned to the caller (source-verified).
- **Fix assessment:** Valid. If the fallback charge is deliberate (priced hand crew), the tool must say so and return the reason; otherwise queue the order like the cooler gate does (`crop-completion.ts:1445-1477`) with `enablingTool: buy_ppe`/`manage_workforce`.

---

## Confirmed resolved (not re-reported as open)
- **HI-04 (transplants):** `TRANSPLANT_CROPS` carries both flower ids (`transplants.ts:51-60`).
- **HI-05 (pollination):** `CROP_POLLINATION` maps both flower ids with hive density/sensitivity (`bees.ts:641-646`); `requiredHivesPerAcre`/`pollinationFactor`/`bloomSprayHiveRisk` are live callers.
- **HI-06:** specialty documents/slots exist (`specialty-contracts.ts:1012-1034`).
- **AUD-03 (standing):** `buyer-standing.ts#buyerStandingBlock`.
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`).

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — Flower cut labour once-key omits the field, so a second field's cut is free
- **File/symbol:** `src/farmbench/engine/labor.ts#flowerCutPostingKey:210-216` and `#postFlowerCutLabour:233-292`; caller `src/farmbench/engine/crop-completion.ts:1520-1526`.
- **Why:** the posting key is `${cropId}:${yearIndex}:${cut}`, while `cut` is the per-field `cutsThisYear` (`crop-completion.ts:1518-1524`) and postings live farm-wide (`labor.ts:222,304-307`). Two fields of the same flower crop cutting their Nth time in the same year produce the same key; the second `postFlowerCutLabour` returns the first field's posting (`labor.ts:244-245`), so no worker hours or pay are recorded for the second field's cut. The harvest still settles, so the second cut's labour is free and the worker's day is under-charged.
- **Fix:** include the field id (or harvest order id) in `flowerCutPostingKey`; keep it stable across retries of the same order.
- **Positive regression:** two cut_flowers fields each complete cut 1 in the same year → two postings and two labour charges.
- **Negative regression:** retrying the same field's cut does not double-charge (same key).

---

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| HI-01 | Confirmed | No flower branch in protected/climate modules (`protected-cultivation.ts:15`, `greenhouse-climate.ts:258`) |
| HI-02 | Corrected | Medium -> Low; bunch settlement is already correct, naming/typing only |
| HI-03 | Confirmed | Generic pollination only (`bees.ts:626-646,690-715`) |
| HI-04 | Confirmed | No flower NAV slice; fix target is `scoring.ts#computeDetailedNav` |
| HI-05 | Confirmed | Stale symbol: current owner `tools/registry/storage.ts#holdFlowers:1283-1372` |
| HI-06 | Confirmed | Fallback charge at `crop-completion.ts:1605-1626` |
| NEW-01 | New | Cut-labour once-key collides across fields |

Verdict: unchanged - Partially functional; economics Not verifiable. The report also reuses HI-04/HI-05 for both open and resolved items (e.g. "HI-05 is resolved" vs open HI-05 `holdFlowers`); the resolved-list references should be renamed to avoid ambiguity.
