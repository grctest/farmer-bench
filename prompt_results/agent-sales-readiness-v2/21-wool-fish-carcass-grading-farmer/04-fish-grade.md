# 04 — Fish grade

Find live callers of `fishGrade`; does the grade change price or buyer acceptance?

## Source trace (`source-verified`)

- Declaration: [`animal-enterprises.ts:443`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:443). Thresholds from [`FISH_GRADE_HEALTH_THRESHOLDS`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:185): health ≥85 → A, ≥70 → B, else C. A missing health defaults to 100 (A).
- Price table: [`FISH_GRADE_MULTIPLIER`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:132) = `{A: 1.1, B: 1.0, C: 0.85}`; `FISH_GRADE_MULTIPLIERS` is the published plural alias.
- Live callers:
  - [`harvestFishPond`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:1375) (grade at :1427) stamps the lot `grade` and computes `valueCents = qty × fishPrice × FISH_GRADE_MULTIPLIER[grade]`. Early harvest also caps grade at B/C.
  - [`observe.ts:6309`](/workspace/farmer-bench/src/farmbench/engine/observe.ts:6309) adds `grade` to each observation pond row.
  - [`observe-alerts.ts:2251`](/workspace/farmer-bench/src/farmbench/engine/observe-alerts.ts:2251) emits a pond grade alert with the multiplier.
- Settlement: [`sellFish`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:1642) re-reads the lot's stamped grade, quotes `fishProvisionalPrice().centsPerLb × FISH_GRADE_MULTIPLIER[grade]`, and pays that through `settledLotPriceCents` (neutral `US No. 1` grade label so the table is not applied twice). Callers cannot supply a price.
- Buyer acceptance: **none.** `sellFish` checks a lien guard, `DEAD_FISH_NOT_SALEABLE`, and `fishLotConsumptionBlock` (hold/quarantine/unsound grades). There is no buyer-standing or grade-based acceptance gate. `lat.md/livestock-systems.md:135` says this block "blocks grade-C lots", but the code does not: grade `C` is not in `UNSOUND_LOT_GRADES`.

## Seed-1 probe results (`runtime-probed`)

End-to-end fish loop (owned land required; clock set to day 60 for the aquaculture season; harvest work order activated):

- `build_fish_pond` on a leased starting field → `FIELD_NOT_OWNED` (`enablingTool: buy_land`); after marking the parcel owned, `build_fish_pond` → `INSUFFICIENT_CASH` (`enablingTool: borrow_operating_line`); after crediting capital it builds `POND-0-1` at 40 acres (400,000c/acre).
- `stock_fish_pond` on day 1 → `OUT_OF_SEASON` (`enablingTool: get_lifecycle_chain`); in-season (day 60) it stocks 500 fingerlings.
- After 120 direct engine grow-out nights: 247 survivors, health 100, `grade: "A"`, harvest 371 lb, lot `valueCents: 204,050`.
- `sell_fish {quantityLb: 371}` → `revenueCents: 204,050` (500c × 1.1 × 371).
- Grade comparison on 100 lb lots: A → 55,000c, B → 50,000c, C → 42,500c. Price gap is real.
- `sell_fish` with forged `price`/`priceCentsPerLb` args: the extra keys are silently accepted/ignored (no `INVALID_SALE`), unlike `sell_product`.
- `sell_product {product: "fish"}` → `NOT_FOUND`.
- `get_fish_pond_status` returns `healthPct` and the static multiplier table, but **no `grade` field**; only `buildObservation().ponds` carries `grade`.

## Verdict

**Grade works on price; there is no buyer acceptance step.** `fishGrade` has live callers and its A/B/C multipliers reach settled cash. Acceptance is limited to lien/dead/held-lot gates and does not vary by grade. Two defects: the public pond status tool omits the grade (and health thresholds), and the docs claim grade C is blocked when it is actually saleable.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
