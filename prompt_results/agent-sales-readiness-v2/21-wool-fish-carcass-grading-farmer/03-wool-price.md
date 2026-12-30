# 03 — Wool price

Trace `WOOL_CENTS_PER_LB`; is the rate actually applied to a settled payment?

## Live-caller trace (`source-verified`)

- Declaration: [`animal-enterprises.ts:39`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:39) — `WOOL_CENTS_PER_LB = 113`.
- Callers:
  - [`animal-enterprises.ts:362`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:362) — `shearWool` passes `priceCentsPerLb: WOOL_CENTS_PER_LB * gradeMultiplier(grade)` into `applyWoolClip`, which stamps the minted wool lot's `valueCents`.
  - [`animal-care.ts:664`](/workspace/farmer-bench/src/farmbench/tools/registry/animal-care.ts:664) — the `manage_livestock action=shear` path passes the same expression.
  - [`observe-alerts.ts:5295`](/workspace/farmer-bench/src/farmbench/engine/observe-alerts.ts:5295) — pre-sale `herd.wool.priceCentsPerLb` readout.
- Sale path: `sell_product` → [`sellLivestockProduct`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:481) → [`livestockProductBaseQuoteCents`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:228) reads the **catalog** `wool` base price (113c) → `settledLotPriceCents` applies the lot's grade multiplier and welfare multiplier.

So the constant is applied to the **book value** of the clip and to the observation readout, while the **settlement quote** comes from `products/livestock.json`. They currently agree (113), so the realized cash price equals `WOOL_CENTS_PER_LB × gradeMultiplier × welfareMultiplier` — but the constant is a second, unbound price authority.

## Seed-1 probe results (`runtime-probed`)

- `buy_livestock sheep × 50` → `shear_wool` → one lot `WOOL-0-H-002`, 400 lb, grade **B**, `valueCents: 40,680` (= 400 × 113 × 0.9).
- Immediate `sell_product wool` → `STANDSTILL_BLOCK` (arrival 0 days ago; 6 days remaining). After advancing 7 days and stamping a movement certificate the sale succeeds.
- `sell_product wool` with caller `price` / `priceCentsPerLb` → `INVALID_SALE` (`product price is catalog-controlled`).
- Sale of 1 lb: `priceCentsPerUnit: 102` (= 113 × 0.9), `revenueCents: 106`, `welfareMultiplier: 1.039`. The rate is on the settled payment.
- Equal 100 lb lots injected at A/B/C:
  - A: `revenueCents 11,741` (≈117.4c/lb)
  - B: `revenueCents 10,598` (≈106.0c/lb)
  - C: `revenueCents 8,416` (≈84.2c/lb)
  The grade gap is real and monotone.

## Dead/duplicated constants

- `WOOL_KG_PER_HEAD = 3.5` ([`animal-enterprises.ts:38`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:38)) has **zero callers** in `src/` or `tests/`. The live shearing yield uses `WOOL_LB_PER_SHEEP_SHEARING = 8` lb (≈3.63 kg) at [`livestock-husbandry.ts:1838`](/workspace/farmer-bench/src/farmbench/engine/livestock-husbandry.ts:1838). The documented 3.5 kg/head is not what the engine pays.
- `KG_PER_LB` in the same file has no callers either (`livestock-genetics.ts` defines its own private copy).
- `wool` has a catalog price identical to `WOOL_CENTS_PER_LB`. A catalog edit changes the payable quote but not the clip book value or the observation readout, so the two can silently drift.

## Verdict

**The rate reaches cash today, but `WOOL_CENTS_PER_LB` is not the settlement authority.** The sale pays the catalog quote; the constant is a duplicate authority used for the minted book value and the pre-sale readout. `WOOL_KG_PER_HEAD` is dead and disagrees with the live 8 lb/sheep yield.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
