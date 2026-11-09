# Implementation Holes, Round 2 — What Realistic Farm Control Is Still Missing

**Date:** 2026-11-09
**Scope:** committed tree including the Round-1 closure pass (seed/chemistry shop,
`buy_livestock`, `lease_machine`, contractor booking, `spray/irrigate/terminate`,
labor enforcement, six-channel stress, crop `failed` stands). Spot-verified present:
`catalog/data/products/{seed,crop_protection,bedding}.json`,
`tools/registry-livestock-sales.ts`, `tests/unit/engine/holes-closure.test.ts`.
**Method:** walk the 103-name tool registry against the Plan 14 §6 farming-year
checklist, Plan 24 canonical spec, and Plan 16 hard-mode list. A row in 14 §6 is a
P0 gap by its own rule if no legal tool path, time/cost charge, and documented
mechanic exist.
**Short answer:** the agent can now do a day's work in every enterprise, but most
of *farm management* — input depth, operation consequences, livestock husbandry,
grain marketing, land, risk, and information — is still missing or stubbed.

---

## 1. Buying inputs — can the agent source like a farmer? — PARTIAL
1. **One SKU per crop, no variety choice.** `seed.json` has 15 single SKUs;
`rankVarieties` is referenced only inside `varieties.ts`/`crop-operations.ts`
(germination only). No RM/trait/treatment options, no germination test, no
refuge/stewardship/seed-licence mechanics (14 §6 pre-season rows; HM-31).
2. **Lime is unorderable.** `soil_amendment.json` sets `supplier_id: null`, and
`order_input` resolves `input.supplier || product.supplier_id` → `UNKNOWN_ID`.
Same dead-supplier class as pre-fix bee supply.
3. **No forward-buying, no stock-outs.** All suppliers deliver in 1/3/7 days at
catalog price; `inputAvailability`/stock-out events are never triggered from the
tool path (M7-08 row still open).
4. Bedding is purchasable but nothing consumes it: zero references to
`straw-bedding` outside catalog/tests.

## 2. Field operations — do operations have consequences? — MOSTLY NO
Work-order completion (`scheduler/index.ts:407-427`) applies effects **only** for
orders carrying `effectData` (`plant/fertilize/harvest/spray/irrigate/terminate`).
`till, weed, roll, mulch, stone_pick, bale_straw, haul, unload_grain,
transport_machine, construct, custom_hire` complete burning fuel/wear/time and
change nothing: no residue, no compaction/erosion, no weed-seedbank movement, no
straw inventory from baling, no grain moved by hauling. Consequences:
- Tillage vs no-till vs strip-till are indistinguishable (HM-16).
- `start_work_order` will happily create a `bale_straw` order on a field with no
windrow; there is no mow condición/ted/rake/bale chain and no `hay`/`silage`
product (HM-18).
- No planter calibration, depth control, or replant economics beyond the
provisional population factor; scouting has no tool (14 §6 "scout emergence;
replant decision" is agent narrative only).

## 3. Irrigation — is water a system? — NO
`irrigate_field` adds 0–100 mm to soil water with no equipment, energy, well,
water-right, or scheduling check. The catalog pivot exists but is never required
(HM-20). Drought response is therefore a free action, not a capital decision.

## 4. Pest, weed, disease — is there IPM? — NO
One spray resets pest quality for 21 days (`agronomy.ts` spray-history check).
Missing: scouting tools/reports, economic thresholds, per-pest degree-day or
leaf-wetness models, modes of action / tank-mix / resistance, weed seedbanks and
tillage burial, bee-hazard consequences of spraying (HM-14, HM-15, HM-31;
M5-16 row).

## 5. Livestock husbandry — can the agent *manage* animals? — THIN
Actions are `inspect/feed/collect/water/breed/treat/sell` only
(`tools/registry-livestock.ts:34-415`). No pregnancy check, calving/lambing
assistance, vaccination, shearing, vet visit, or culling-for-condition.
- **No growth.** Broilers, feedlots, lambs are head counts; no gain curves, no
finish weights, no grade-linked pricing (05 §3 happy-path baselines unused).
- **No pasture.** `housing-grazing.ts` still has zero importers; grazing days,
stocking density, and overstocking effects never run.
- **Dairy is a gate, not a system.** `dairy-operations.ts` (154 lines: 305-day
curve, SCC, mastitis, dry-off) still has zero importers; milk flows at a flat
25 units/head/day and only the parlor-ownership gate is enforced. No TMR
consumption (mixer purchasable, never required), no cooling/SCC sale blocks.
- **Manure is a date ban, not management.** Winter application blocked by
calendar; no setbacks, frozen/snow-covered ground detection, incorporation
economics, or storage-capacity pressure (M5-05).

## 6. Bees — PARTIAL (unchanged)
`manage_bees` covers establish/place/feed/water/treat/requeen/split/harvest.
Still open per M8-06: honey grades, extraction labor, dry storage, repositioning,
calibrated forage, buyer standing, geography, lifecycle acceptance.

## 7. Grain marketing & logistics — can the agent merchandise? — THIN
- **Futures are a dead letter.** `buy_futures` appends `kind: 'futures'` to
`scheduled`, which nothing consumes; `close_position` returns `OK` without
looking anything up. No margin, no price, no settlement (24 §10; HM-28).
- **Contracts are forward/deferred only.** `sign_marketing_contract` rejects
everything but `forward`/`deferred_pay`; no HTA, basis, or minimum-price paths
despite 24 §10.
- **Grain teleports to market.** `sell_spot` settles lots straight out of
inventory; `haul_load`/`schedule_delivery` exist but are not prerequisites, and
there are no elevator queues, slots, or local-basis queues (M7-06/M7-36).
- **Quality is unpriced.** `mycotoxinRiskIndex` is exported from `index.ts`
only — never called; no dockage, protein/oil spreads, or grade-linked payout
(HM-17).

## 8. Land — can the agent build a land base? — LEASE-ONLY
No buy-land tool exists (parcel/lease engine is lease-only). No auctions,
neighbor bidding, or rent renegotiation against the commodity cycle (HM-09,
HM-27; M7-15). Programs are two rows in `finance.json` (`arc_plc`,
`insurance_deadline`); `apply_grant` is generic, with no base-acre election,
CRP ranking, or stacking mechanics (M7-17/M7-23, HM-35).

## 9. Money, tax, compliance — PARTIAL
Lender/credit status is read-only (`get_lender_status`, `get_credit_status`); no
covenant tests, balloons, or refinancing (HM-08; M7-24/M7-27). Tax is helpers
plus `get_tax_status` — no filing, payment, depreciation election, or deferral
mechanics (HM-36; M7-16). Structures have condition but no repair/maintenance
tool; fence/waterers/bins degrade nowhere except via upkeep reserve postings.

## 10. Labor — hiring works; workforce management is thin
Certifications are free text at hire — there is no training/certification path,
so `NOT_CERTIFIED` is a hire-time typo check, not workforce development. No
time-off enforcement, seasonal-ramp verification, or quit/productivity coupling
beyond fatigue (M7-03/M7-31; HM-10 key-person risk untouched).

## 11. Risk — four events vs a farming year — THIN
Catalog has exactly `drought, frost, breakdown, price_spike`
(`events/events.json`). No hail, flood, wind/derecho, heat dome, fire, theft,
wildlife, stock-out, pest outbreak, or disease events (Plan 10: 30+; M8-07).
Staging/reveal exists; the weather that would trigger the missing events is
unmodeled (no hail swath, hail/frost pockets per B3).

## 12. Information — can the agent learn and plan? — THIN
No marketing-plan record, no purchasable sensors/probes/stations (HM-25), no
variety strip trials (HM-19), no per-zone management (HM-23/24). `update_memory`
is generic; the 14 §6 rows for marketing plans, winter workshops, and lender
packages have no dedicated tool path.

## 13. Calibration — the universal caveat
Every price, rate, slope, threshold, drift, and cap introduced or kept in Round 1
is `provisional`/`low-confidence` by the repo's own definition. No USDA ±15%
yield pass, no loss-ratio proof, no M13-10 external review (Blocked). The
mechanics above are built; the numbers are not yet true.

## 14. What would close the "farm manager" gap (ordered, mechanics only)
1. **Consequence wiring for existing ops:** tillage/residue, weed-seedbank,
straw/manure mass flows, haul-before-sale prerequisite, elevator slots.
2. **Input depth:** lime/bee-supply-style supplier fix is done for most; add
forward-buy + stock-outs; multi-SKU varieties with trait choice.
3. **Marketing:** real futures margin/settlement, HTA/basis/min-price contracts,
grade-linked payout, mycotoxin/dockage settlement.
4. **Husbandry:** growth/gain curves, pasture tick wiring, vet/pregnancy/calving
actions, dairy curve + SCC/mastitis + TMR consumption.
5. **Land & programs:** purchase path, ARC/PLC election mechanics, CRP depth.
6. **Risk:** hail/flood/fire/theft/wildlife/pest-outbreak events with
weather-triggered detection.
7. **Money:** covenant/balloon/refi, tax filing/payment, structure repair.
8. **Calibration + M13-10 review** before any published comparison.

*Evidence index: tool names, `file:line` above, plus `plans/14-lifecycle-roadmap.md
§6`, `plans/16-hard-mode-and-advanced-concepts.md` HM-ids, `plans/24-canonical-spec.md`,
and `todo/0{0,1,2,3,4,5,6}-*.md` M-rows.*
