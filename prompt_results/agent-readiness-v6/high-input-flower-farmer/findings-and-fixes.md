# Findings and fixes — high-input premium flower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 3 · Low 3.

---

## HI-01 (Medium, source-verified) — Protected cultivation and greenhouse climate are not flower-aware
- **File/symbol:** `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC`, `#advanceProtectedNight`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `#advanceGreenhouseNight`.
- **Why:** neither module imports or branches on flower identity (`grep` for flower in these files returns nothing but a generic `@lat` comment and a crop-agnostic forecast note). A premium flower climate (high RH for vase life, cool bloom, botrytis pressure) is weighted like any field crop, so paid climate tuning does not reach flower grade distinctly.
- **Exact fix:** add a flower branch in `greenhouseDiseaseFactor` and `protectedYieldFactor` keyed off `isFlowerCropId`, using flower-specific humidity/temperature bands from `flower-quality.ts`.
- **Positive regression:** a vented cool humid house keeps a flower stand's grade higher than an unvented hot one.
- **Negative regression:** a grain crop's protected factor is unchanged.

## HI-02 (Medium, source-verified) — Florist programme rides bushel-named specialty machinery
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts:1010-1038` (`premiumCentsPerBu: 18`, `unit: FLOWER_SALE_UNIT`), consumer `#specialtyProgrammePremiumCentsPerBu`.
- **Why:** the florist contract is bunch-denominated but its premium is stored and read as per-bushel; the generic settlement path does not unit-type the premium, so a future reader can scale it by bushels.
- **Exact fix:** introduce `premiumCentsPerUnit` with a `unit` discriminator and make `specialtyProgrammePremiumCentsPerBu` return 0 for bunch programmes, or convert explicitly by `unit`.
- **Positive regression:** florist settlement pays 18c/bunch exactly once.
- **Negative regression:** a legacy bushel programme pays its per-bushel premium unchanged.

## HI-03 (Medium, source-verified) — No flower-specific pollination seam or contract
- **File/symbol:** `src/farmbench/engine/bees.ts` (`CROP_POLLINATION:641-646`, `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`).
- **Why:** HI-05 is resolved (flower ids are mapped and hives change yield), but the only seam is the generic apiary factors over a flowering stage; there is no flower-specific pollination contract or bloom-coverage gate, so a premium "pollination for bloom grade" workflow is generic at best.
- **Exact fix:** add a flower bloom-coverage term (bloom count from `evaluateFlowerQuality`) to `pollinationFactor` and a flower-scoped hive-siting advisory.
- **Positive regression:** a hive placed at bloom raises flower grade/bloom count.
- **Negative regression:** a hive outside the bloom window does not.

## HI-04 (Low, source-verified) — No separate flower NAV line
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `scoring.ts#computeDetailedNav`.
- **Why:** cooler, structure and held bunches fold into generic slices; payback cannot be isolated.
- **Exact fix:** add a flowers slice keyed off `isFlowerLot` plus a cooler tag.
- **Positive regression:** held bunches appear once in the flowers slice.
- **Negative regression:** grain does not.

## HI-05 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `storage.ts#holdFlowers:1348-1390`; consumer `crop-quality.ts:1259-1264`.
- **Why:** Night re-derives the mode from cooler condition; the persisted record cannot state it.
- **Exact fix:** persist `holdingMode` and prefer it in `advanceFlowerQuality`.
- **Positive regression:** readout reports the actual mode.
- **Negative regression:** a failed cooler still downgrades.

## HI-06 (Low, source-verified) — Cut labour fallback charges cash
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1605-1626`.
- **Why:** missing worker/PPE/shift cap still posts a labor/cash line.
- **Exact fix:** queue/reject with enabling tool.
- **Positive regression:** no worker → queued, no charge.
- **Negative regression:** employed worker → one line.

---

## Confirmed resolved (not re-reported as open)
- **HI-04 (transplants):** `TRANSPLANT_CROPS` carries both flower ids (`transplants.ts:51-60`).
- **HI-05 (pollination):** `CROP_POLLINATION` maps both flower ids with hive density/sensitivity (`bees.ts:641-646`); `requiredHivesPerAcre`/`pollinationFactor`/`bloomSprayHiveRisk` are live callers.
- **HI-06:** specialty documents/slots exist (`specialty-contracts.ts:1012-1034`).
- **AUD-03 (standing):** `buyer-standing.ts#buyerStandingBlock`.
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`).
