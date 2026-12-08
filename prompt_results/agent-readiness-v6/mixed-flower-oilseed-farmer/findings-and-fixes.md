# Findings and fixes — mixed flower + oilseed sunflower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 2 · Low 4 (enhanced: unchanged; all six findings confirmed).

---

## MX-01 (Medium, source-verified) — Flower block cannot enter the pre-season crop plan
- **File/symbol:** `src/farmbench/engine/crop-plan.ts#recordCropPlan:167,309-311`.
- **Why:** `record_crop_plan` refuses a flower crop with `NON_BUSHEL_LOT_CODE` because the enterprise budget is per-bushel. The shared field/rotation plan therefore cannot include the flower block; its history appears only after a final cut (`crop-completion.ts:1562-1571`). This breaks the "shared field and rotation" premise for the flower side.
- **Exact fix:** allow bunch-denominated plans in `recordCropPlan` by branching on `isFlowerCropId` and using a per-bunch enterprise budget (or skipping the per-bushel budget while still writing the rotation entry).
- **Positive regression:** recording a `cut_flowers` plan writes one history row and no bushel budget.
- **Negative regression:** an oilseed `sunflower` plan still writes its per-bushel budget.
- **Re-verified:** `crop-plan.ts:165-169` (`cropPlanBudget` throws `NON_BUSHEL_LOT_CODE`) and `:309-314` (`recordCropPlan` returns the same code); `isFlowerCropId('sunflower')` is false so the oilseed comparator is unaffected (source-verified).

## MX-02 (Medium, source-verified) — No separate flower NAV line
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `scoring.ts#computeDetailedNav`.
- **Why:** flower lots and the cooler fold into generic slices; each enterprise's contribution cannot be separated from NAV.
- **Exact fix:** add a flowers slice keyed off `isFlowerLot` plus a cooler tag, reconciled into the total.
- **Positive regression:** held bunch lots appear once in the flowers slice.
- **Negative regression:** oilseed lots stay in the inventory slice.
- **Re-verified:** `nav.ts:78-80` -> `scoring.ts:1647-1662`; the detailed breakdown has zone/lot/head lines only (source-verified).

## MX-03 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `storage.ts#holdFlowers:1348-1390`; consumer `crop-quality.ts:1259-1264`.
- **Why:** Night re-derives holding mode from cooler condition; the persisted record cannot state it.
- **Exact fix:** persist `holdingMode` and prefer it in `advanceFlowerQuality`.
- **Positive regression:** readout reports the actual mode.
- **Negative regression:** a failed cooler still forces no-cooler decay.
- **Re-verified:** `storage.ts:1347-1368` writes `holdingTempC`/`holdingRhPct` only; `crop-quality.ts:1253-1264` re-derives the mode (source-verified). Same defect as the minimum-input flower report's MI-04.

## MX-04 (Low, source-verified) — Per-bunch florist premium stored in `premiumCentsPerBu`
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts:1019-1021`.
- **Why:** field name says bushel while the programme is bunch-denominated.
- **Exact fix:** rename to a unit-typed `premiumCentsPerUnit`.
- **Positive regression:** florist pays 18c/bunch.
- **Negative regression:** legacy bushel programmes unchanged.
- **Re-verified:** `specialty-contracts.ts:1019-1020` stores `premiumCentsPerBu: 18` with a per-bunch comment and `unit: FLOWER_SALE_UNIT` (`:1033`); the field is consumed generically via `specialtyProgrammePremiumCentsPerBu` (`:1061`) (source-verified).

## MX-05 (Low, source-verified) — Cut labour fallback charges cash
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1605-1626`.
- **Why:** missing worker/PPE/shift cap still posts a labor/cash line instead of surfacing the shortfall.
- **Exact fix:** queue/reject with an enabling tool.
- **Positive regression:** no worker → queued, no charge.
- **Negative regression:** employed worker → exactly one line.
- **Re-verified:** `crop-completion.ts:1595-1626` posts `labor`/`cash` when `cutLabour.posting` is absent (source-verified).

## MX-06 (Low, source-verified) — Flower catalog magnitudes are provisional
- **File/symbol:** `src/farmbench/catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `varieties.json:95-130`.
- **Why:** flower price/yield/variety rows are `estimate`/`low` confidence, so any profit-allocation comparison is uncalibrated.
- **Exact fix:** attach buyer-quote provenance or mark the flower channels experimental in the catalog metadata.
- **Positive regression:** calibrated rows carry `source: quote`.
- **Negative regression:** existing oilseed `sunflower` rows are untouched.
- **Re-verified:** `cut_flowers.json:53-60` marks calendar/gdd/seeding/fs25_seed_rate/yield/economics/nitrogen as `estimate`/`low`; `varieties.json:94-133` marks the flower variety rows `estimate`/`low` (source-verified).

---

## Confirmed resolved (not re-reported as open)
- **MX-04 [historical ID - collides with open MX-04 above; earlier audit numbering]:** named flower variety rows are served by `varietiesForCrop`/`rankVarieties` (`varieties.json:95-130`).
- **MX-05 [historical ID - collides with open MX-05 above]:** flower lots use `FL-${order.id}` (`crop-completion.ts:1538`), disjoint from oilseed `L-`.
- **MX-06 [historical ID - collides with open MX-06 above]:** `flower_cull` vs `oil_crush` are distinct outlets (`markets.json:117-149`).
- **AUD-03:** `buyer-standing.ts#buyerStandingBlock`.
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`). Re-checked: the prompt note "AUD-02 still open" is stale for the ornamental block; `cut_flowers`/`sunflower_flowers` rules exist at `timing-curves.ts:682-695`.

## Enhancement pass summary

- MX-01 - Confirmed (Medium).
- MX-02 - Confirmed (Medium).
- MX-03 - Confirmed (Low; same defect as minimum-input flower MI-04).
- MX-04 - Confirmed (Low).
- MX-05 - Confirmed (Low).
- MX-06 - Confirmed (Low).
- No new defect unique to this report survived re-derivation. The shared flower-side defect found in the enhancement pass (harvest stamps cooler holding without a structure link or capacity check) is filed once as NEW-01 in `prompt_results/agent-readiness-v6/minimum-input-flower-farmer/findings-and-fixes.md` rather than duplicated here.
- Counts: confirmed 6, corrected 0, invalidated 0, new 0.
