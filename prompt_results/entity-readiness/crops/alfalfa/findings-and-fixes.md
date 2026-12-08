# Alfalfa findings and fixes

Severity-ranked. Each finding is per-entity (alfalfa) unless marked shared.

---

## AF-ALF-H1 — Four-cut window is advisory only; forage loop allows one cut per field-year

- **Severity:** High
- **Location:** `src/farmbench/engine/forage.ts:415` (`forageCutBlockReason`), `src/farmbench/tools/registry-work-order-harvest.ts:326-345`
- **Claim vs current source:** The prompt/design expects a perennial stand cut four times in months [5,6,8,9] around rain windows. Current source publishes the months (`alfalfa.json`, `observability.ts:1752`) but never requires a cut to fall in them, and `forageCutBlockReason` refuses a second bale-cut of the same field in a crop-year (`field.lastForageCutYearIndex === clock.yearIndex` → `NO_FORAGE_STAND`). The graded `harvest_field` path can re-cut (perennial reset at `crop-completion-harvest.ts:196-219`) but is not month-gated either.
- **Why it matters:** A multi-cut perennial's core production loop cannot be exercised four times through the forage bale path, and timing risk (cutting into rain, cutting outside the window) is not enforced, so the harvest-timing stage is not really consequential.
- **Exact fix:** In `forageCutBlockReason`, replace the single-cut-per-year refusal with a per-cut counter keyed on `cutIndex` and allow cuts up to `harvest.months.length`; in `registry-work-order-harvest.ts`, add a `months` branch mirroring the `date_range` gate that warns/blocks cuts outside `crop.harvest.months`.
- **Positive regression:** Plant alfalfa, advance to month 5, mow/rake/bale; repeat in months 6, 8, 9 → four distinct lots and four history rows; a cut in month 7 is refused or penalised.
- **Negative regression:** A second cut attempt in the same month is still refused; a non-perennial crop is unaffected.
- **Re-verified:** `forage.ts:449-459` (the per-field-year block), `registry-work-order-harvest.ts:322-369` (only `date_range` crops are window-gated), `observability.ts:1751-1754`, `crop-completion-harvest.ts:198-220` (source-verified).

---

## AF-ALF-M1 — Forage yield band inconsistent with catalog ceiling

- **Severity:** Medium
- **Location:** `src/farmbench/engine/forage.ts:93` (`FORAGE_CROPS.alfalfa.yieldKgHa = 6_000`) vs `src/farmbench/catalog/data/crops/alfalfa.json` (`yield_ceiling 6 t/ac`)
- **Claim vs current source:** Catalog says 6 t/ac (≈13,400 kg/ha). The forage bale path uses 6,000 kg/ha per cut. If per cut, annual tonnage would be ~24,000 kg/ha (≈10.7 t/ac); if annual, it is ~0.45 t/ac. Neither matches the catalog reference, and the comment does not say which.
- **Why it matters:** Realised forage revenue is set by the wrong magnitude, making the economic result misleading.
- **Exact fix:** Derive `yieldKgHa` from the catalog `yield_ceiling` (and `expectedCutsPerYear`) in `forage.ts`, or document explicitly that it is per-cut and reconcile the catalog ceiling.
- **Positive regression:** A full alfalfa season's summed bale tonnage equals catalog 6 t/ac within tolerance.
- **Negative regression:** Non-alfalfa forage crops keep their current bands.
- **Re-verified:** `forage.ts:80-103` (yieldKgHa now at `:93`), `alfalfa.json:40-43` (source-verified).

---

## AF-ALF-M2 — `terminate_cover` banks a legume N credit for an alfalfa stand

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-operations.ts:1395-1397` (`wholeFieldCover` includes `'alfalfa'`), `:1428` (`coverCropNitrogenCredit`)
- **Claim vs current source:** Terminating an alfalfa stand through the cover path returns biomass nitrogen via `coverCropNitrogenCredit`, treating a perennial forage termination like a terminated cover crop. Alfalfa has no `soil_service_credit`, but it receives the generic cover N flux.
- **Why it matters:** Conflates two lifecycles and can silently bank N that belongs to the P/K/N settlement of the final alfalfa cut; also blurs the cover/forage boundary the prompt cares about.
- **Exact fix:** Restrict `wholeFieldCover` to true cover ids (e.g. `cover_mix` and `INTERCROP_PROFILES` members) or route alfalfa termination through a forage-specific termination that does not double-bank N.
- **Positive regression:** Terminating a cover_mix still returns its biomass N exactly once.
- **Negative regression:** Terminating alfalfa does not post a cover N credit (or posts an explicitly documented one).
- **Re-verified:** `crop-operations.ts:1395-1397,1424-1429` (line drift only; `wholeFieldCover` moved from `:1401` to `:1395-1397`) (source-verified).

---

## AF-ALF-L1 — Catalog base price 15,000¢/t vs prompt 20,000¢/t (AF-02)

- **Severity:** Low (prompt/doc drift)
- **Location:** `src/farmbench/catalog/data/crops/alfalfa.json` `base_price.amount_cents`
- **Claim vs current source:** Prompt reference is 20,000¢/t; catalog is 15,000¢/t. Source is internally consistent; the prompt is stale.
- **Why it matters:** Paper gross and agent expectations differ by 25%.
- **Exact fix:** Update the prompt/reference (or the catalog if 20,000 is intended) so one number is authoritative.
- **Positive regression:** A test asserts catalog price equals the published reference constant.
- **Negative regression:** Other crops' prices unchanged.
- **Re-verified:** `alfalfa.json:45-49` (`amount_cents: 15000`, unit `t`); `prompts/plan-prompt/crops-14-alfalfa.md:24,70` still names 20,000¢/t (source-verified).

---

## AF-ALF-L2 — lat.md says 12%/yr stand decay; source is 8%/yr (AF-01)

- **Severity:** Low (documentation drift)
- **Location:** `lat.md/crop-operations.md:51`, `lat.md/crops.md` vs `src/farmbench/engine/crop-quality.ts:592-595`
- **Claim vs current source:** Docs say 12%/yr; `alfalfaStandAgeFactor` uses 0.08 (8%/yr), which matches the prompt. Source is correct; docs are stale.
- **Why it matters:** Agents reading lat.md form the wrong expectation of stand life.
- **Exact fix:** Correct the two lat.md sentences to 8%.
- **Positive regression:** `lat check` passes with the corrected text.
- **Negative regression:** The function value at year 2 stays 0.92.
- **Re-verified:** `crop-quality.ts:592-595` returns `clamp(1 - max(0, age-1) * 0.08, 0.65, 1)`; `lat.md/crop-operations.md:51` says "lose 12% per year past age one down to 0.65" (source-verified).

---

## AF-ALF-L3 (shared) — Cover-mix forage path mints a saleable hay lot

- See the cover-mix audit `CM-HAY-H1`. It is shared machinery (`forage.ts`), but for alfalfa the equivalent hay lot is legitimate; recorded here only to keep the boundary explicit.
- **Enhancement pass:** not re-derived here (cross-report shared issue; the cover-mix report is outside this batch). Disposition: **deferred, not invalidated**.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| AF-ALF-H1 | Confirmed (line refs refreshed) |
| AF-ALF-M1 | Confirmed (stale line 88 -> 93) |
| AF-ALF-M2 | Confirmed (stale line 1401 -> 1395-1397) |
| AF-ALF-L1 | Confirmed |
| AF-ALF-L2 | Confirmed |
| AF-ALF-L3 | Deferred (shared cross-report pointer; not re-derived in this batch) |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 0 new. No new alfalfa-specific defect was found in the re-checked area (forage cut path, cover termination, stand-age and yield authorities); no speculative findings were added.
