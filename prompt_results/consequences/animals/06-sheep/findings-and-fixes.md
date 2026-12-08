# Findings and fixes — sheep

Counts: Critical 0 · High 0 · Medium 1 · Low 2.

Enhancement-pass counts (current source): Critical 0 · High 1 · Medium 1 · Low 2
(confirmed 2 · corrected 1 · invalidated 0 · new 1).

## Resolved since prior audit

No prior audit artifacts exist in this output directory (it was empty at start).

---

## S-01 (Medium) — Wool clip is graded once at shear and carries no storage/provenance metadata

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#shearWool`
  (:268); lot construction at :304-313 (`id`, `productId`, `quantity`, `unit`,
  `valueCents`, `grade` only).
- **Why it matters:** the egg path stamps `origin` and `storageQuality` and can step a
  lot's grade down on warm/stale storage (`species-husbandry.ts:1018-1063`), but the
  wool lot carries neither. A clip stored wet or contaminated after shearing keeps its
  shearing-day grade and value forever, so post-shear degradation and buyer refusal on
  storage grounds cannot occur.
- **Exact fix:** stamp `origin: { herdId, yearIndex, day }` and `storageQuality: { storedYearIndex, storedDay }`
  on the wool lot, and add a Night wool-storage pass that steps the grade down (never up)
  from persisted moisture/condition, mirroring the egg cold-chain loop.
- **Positive regression:** shear a `B` clip, store it damp for the documented window →
  grade steps to `C` and `valueCents` is repriced at sale.
- **Negative regression:** a dry, promptly sold clip keeps `B` and its original value.

Re-verified: `animal-enterprises.ts:268-317` (source-verified); egg cold chain at
`species-husbandry.ts:1018-1063`. **Improved fix:** there are two wool-lot producers, not one -
`husbandry_task shear` (`tools/registry/animal-care.ts:625-667`) also appends
`WOOL-<year>-<herdId>` with the same minimal fields. Apply the metadata/aging fix to both, or
consolidate them into one owner first (see NEW-01). Sale-side note: revenue is
`catalog wool base_price x quantity x gradeMultiplier(lot.grade)`
(`registry-livestock-sales.ts:559-583,1102-1109`), so the persisted `grade` is the only
post-shear quality signal the buyer sees; `valueCents` is book value only.

## S-02 (Low, corrected) — Wool price is a provisional constant

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB`
  (:31), commented "Published wool yield and price (provisional)" (:29).
- **Why it matters:** the wool outlet's entire economic value rests on an uncalibrated
  constant, so wool profitability is unverified rather than measured.
- **Exact fix:** bind wool price to the catalog provisional-register (as fish price does
  via `fishProvisionalPrice`) and publish `constantId`/limitation on the readout.
- **Positive regression:** catalog override changes the settled wool value.
- **Negative regression:** absent an override the fallback 113c is used and disclosed as provisional.

**Correction (enhancement pass):** `WOOL_CENTS_PER_LB` (`animal-enterprises.ts:31`) prices the
clip's **book value** at shear (`:287-289`, and `animal-care.ts:636-638`), not the sale. The wool
sale settles from the catalog `wool` base price times quantity and the lot-grade multiplier
(`registry-livestock-sales.ts:559-583,1102-1109`), then removes the lot's book value. So the
constant is an inventory-valuation authority, and the "entire economic value" wording is
over-scoped; the proposed provisional-register binding is still valid and should cover both
shear producers plus the catalog sale price.

## S-03 (Low) — Moisture taint is hard-coded off in wool grading

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`
  (:43-49): `fleeceConditionGrade(herd, ordinal, false)`.
- **Why it matters:** wet fleece damage is never priced directly at the wool outlet; the
  code comment argues health already absorbed it, but that is an indirect and unverified
  channel. A wet clip can therefore grade higher than its condition warrants.
- **Exact fix:** derive the moisture flag from persisted fleece/weather state instead of a
  literal `false`, and let `fleeceConditionGrade` cap the grade when it is set.
- **Positive regression:** a flock with wet-fleece state grades at most `B`.
- **Negative regression:** a dry flock grades by health alone, unchanged.

Re-verified: `animal-enterprises.ts:43-49`; `fleeceConditionGrade` taint ladder at
`livestock-husbandry.ts:1978-2003` (source-verified). The taint branch is live code -
`moistureTaint` drops A→B and B→C - but no caller passes true for sheep wool.

## Resolved / still-open
None to report (no prior audit present).

---

## New findings (enhancement pass)

## NEW-01 (High) — `husbandry_task shear` mints both a wool lot and a collectable wool bucket, so one clip can become two lots

- **Severity:** High (economic double-credit; not a harness crash)
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/tools/registry/animal-care.ts` shear block
  (:625-667): appends `WOOL-<year>-<herdId>` to `inventory` (:641-651) **and** adds
  `woolLb` to `productUnits` and `productUnitsByProductId.wool` (:652-666).
  `src/farmbench/tools/livestock/registry-livestock.ts#DAILY_COLLECT_PRODUCTS` lists
  `sheep: ['wool']` (:425-429); `resolveProductUnitDraw` (:448-475) and the collect
  handler (:1887-1993) then mint a second `wool` lot from that bucket with a fresh
  `origin` and a re-derived grade (`woolGradeForHerd` at :1955-1957).
- **Why it matters:** one annual clip creates two saleable wool lots. The second lot also
  re-grades at collection time: right after shearing `daysSinceShear` is 0, so a clip that
  was stamped `C` at shear can be collected as `A`. Book value lands in `inventory` with a
  `livestock_sales` credit for each lot (`registry-livestock.ts:1758-1771`), inflating both
  inventory and the sales account. The two shear owners also diverge:
  `animal-enterprises.ts#shearWool` (:268-317) does **not** touch `productUnits`.
- **Exact fix:** make one authority own wool. Either (a) drop the `productUnits` /
  `productUnitsByProductId` update from the care-task shear path and keep the inventory lot,
  or (b) drop the lot from the shear path and let `collect product=wool` be the only mint.
  In both cases keep `woolLastShearYearIndex` as the once-per-year gate and delete the
  `sheep: ['wool']` collect entry if wool is no longer bucket-accrued. Also reconcile the two
  shear implementations (care task vs `shearWool`) into one.
- **Positive regression:** shear once, then `manage_livestock action:collect product=wool` -
  expect zero collectable units and exactly one `WOOL-<year>-<herd>` lot; a second shear
  returns `ALREADY_SHEARED`.
- **Negative regression:** an unshorn flock with genuine nightly wool accrual (if any is
  intended) can still collect its bucket exactly once; egg collection for layers is
  unaffected.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| S-01 | Confirmed (fix improved) | `animal-enterprises.ts:268-317`; `species-husbandry.ts:1018-1063`; second producer `animal-care.ts:625-667` |
| S-02 | Corrected (scope) | `animal-enterprises.ts:29-31,287-289`; `registry-livestock-sales.ts:1102-1109` |
| S-03 | Confirmed | `animal-enterprises.ts:43-49`; `livestock-husbandry.ts:1978-2003` |
| NEW-01 | New (High) | `animal-care.ts:625-667`; `registry-livestock.ts:425-429,448-494,1887-1993` |

No finding was invalidated. The carcass-grade/gate mismatch noted for swine (P-02 in
07-swine) also applies to sheep (`sheepCarcassGradeForHerd` passes only `quarantined`,
`livestock-processing.ts:427-436`); it is a latent seam because `livestockSaleGate` refuses
withdrawn or clinically sick animals before any outlet prices them, so it was not raised as a
separate new finding here. Runtime remains not re-probed.
