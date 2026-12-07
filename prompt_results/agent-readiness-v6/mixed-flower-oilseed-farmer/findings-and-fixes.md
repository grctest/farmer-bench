# Findings and fixes — mixed flower + oilseed sunflower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 2 · Low 4.

---

## MX-01 (Medium, source-verified) — Flower block cannot enter the pre-season crop plan
- **File/symbol:** `src/farmbench/engine/crop-plan.ts#recordCropPlan:167,309-311`.
- **Why:** `record_crop_plan` refuses a flower crop with `NON_BUSHEL_LOT_CODE` because the enterprise budget is per-bushel. The shared field/rotation plan therefore cannot include the flower block; its history appears only after a final cut (`crop-completion.ts:1562-1571`). This breaks the "shared field and rotation" premise for the flower side.
- **Exact fix:** allow bunch-denominated plans in `recordCropPlan` by branching on `isFlowerCropId` and using a per-bunch enterprise budget (or skipping the per-bushel budget while still writing the rotation entry).
- **Positive regression:** recording a `cut_flowers` plan writes one history row and no bushel budget.
- **Negative regression:** an oilseed `sunflower` plan still writes its per-bushel budget.

## MX-02 (Medium, source-verified) — No separate flower NAV line
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `scoring.ts#computeDetailedNav`.
- **Why:** flower lots and the cooler fold into generic slices; each enterprise's contribution cannot be separated from NAV.
- **Exact fix:** add a flowers slice keyed off `isFlowerLot` plus a cooler tag, reconciled into the total.
- **Positive regression:** held bunch lots appear once in the flowers slice.
- **Negative regression:** oilseed lots stay in the inventory slice.

## MX-03 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `storage.ts#holdFlowers:1348-1390`; consumer `crop-quality.ts:1259-1264`.
- **Why:** Night re-derives holding mode from cooler condition; the persisted record cannot state it.
- **Exact fix:** persist `holdingMode` and prefer it in `advanceFlowerQuality`.
- **Positive regression:** readout reports the actual mode.
- **Negative regression:** a failed cooler still forces no-cooler decay.

## MX-04 (Low, source-verified) — Per-bunch florist premium stored in `premiumCentsPerBu`
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts:1019-1021`.
- **Why:** field name says bushel while the programme is bunch-denominated.
- **Exact fix:** rename to a unit-typed `premiumCentsPerUnit`.
- **Positive regression:** florist pays 18c/bunch.
- **Negative regression:** legacy bushel programmes unchanged.

## MX-05 (Low, source-verified) — Cut labour fallback charges cash
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1605-1626`.
- **Why:** missing worker/PPE/shift cap still posts a labor/cash line instead of surfacing the shortfall.
- **Exact fix:** queue/reject with an enabling tool.
- **Positive regression:** no worker → queued, no charge.
- **Negative regression:** employed worker → exactly one line.

## MX-06 (Low, source-verified) — Flower catalog magnitudes are provisional
- **File/symbol:** `src/farmbench/catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `varieties.json:95-130`.
- **Why:** flower price/yield/variety rows are `estimate`/`low` confidence, so any profit-allocation comparison is uncalibrated.
- **Exact fix:** attach buyer-quote provenance or mark the flower channels experimental in the catalog metadata.
- **Positive regression:** calibrated rows carry `source: quote`.
- **Negative regression:** existing oilseed `sunflower` rows are untouched.

---

## Confirmed resolved (not re-reported as open)
- **MX-04:** named flower variety rows are served by `varietiesForCrop`/`rankVarieties` (`varieties.json:95-130`).
- **MX-05:** flower lots use `FL-${order.id}` (`crop-completion.ts:1538`), disjoint from oilseed `L-`.
- **MX-06:** `flower_cull` vs `oil_crush` are distinct outlets (`markets.json:117-149`).
- **AUD-03:** `buyer-standing.ts#buyerStandingBlock`.
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`).
