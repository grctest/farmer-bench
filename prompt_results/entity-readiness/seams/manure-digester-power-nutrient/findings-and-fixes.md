# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 2 - Medium 1 - Low 5.

---

## F1 (High) - Annual biogas settlement is keyed to the asset lifecycle, so retire + rebuild pays twice in one year and duplicates the digestate lot id

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:473-478`
  (`biogasSettlementOnceKey`), `:448-450` (`diversifiedLifecycleKey`),
  `:1227-1232` (year guard reads only the current digester), `:1302` (lot id),
  `:486-499` (`nextDiversifiedAssetId`), `:1369-1509` (`retireDiversifiedEnterprise`),
  `src/farmbench/tools/registry/diversification.ts:642-727` (`retire_enterprise`),
  `src/farmbench/engine/storage-logistics.ts:885-931` (`consumeInventoryQuantity`).
- Why it matters: the once key includes `installedDay`, and retirement empties
  the digester list so a rebuild reuses `DIGESTER-<year>-1` with a new
  `installedDay`. In the same `yearIndex` an agent can build, settle, retire,
  rebuild and settle again - two 1,000,000c flat payments in one year, contrary
  to "refuses a second settlement in the same year". The second settlement
  appends a digestate lot with the same id as an unconsumed first lot; the
  inventory has no id-uniqueness invariant, and every consumer addresses lots by
  id, so `consumeInventoryQuantity` adjusts or deletes both lots at once while
  the field receives nutrients for only one. That silently destroys the other
  lot's booked value and corrupts lot accounting. Per cycle the cash is roughly
  neutral (capital -2,000,000, revenue +1,000,000, proceeds +1,200,000,
  discharge -200,000, digestate costs -4,500), so this is state corruption
  rather than a profitable mint, but it is fully caller-reachable.
- Exact fix: key settlement to the farm year alone, not the asset instance -
  e.g. persist a farm-level `biogasSettledYears: number[]` (or use a ledger once
  key `biogas-settlement:<yearIndex>`) and check it in `settleBiogasRevenue`;
  and make the digestate lot id depend on a monotonic settlement sequence
  (`DIGESTATE-<sequence>`), not on a reusable asset id. Alternatively refuse
  `build_digester` in a year already settled and refuse `retire_enterprise`
  while `lastSettledYearIndex === clock.yearIndex`.
- Positive regression: build, settle, retire, rebuild on a later day, settle
  again -> second settlement returns `ALREADY_SETTLED` and inventory keeps one
  lot per settlement.
- Negative regression: a lot id that already exists in inventory must never be
  appended by a settlement (assert uniqueness before append), and a partial
  digestate application must reduce exactly one lot.

---

## F2 (High) - Digestate nutrient hand-off credits nitrogen only and its kg/ha rate grows with field size

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:1557-1560`
  (`appliedKg = min(lot.quantity, max(1, round(acres)))`), `:1590`
  (`nitrogenKgHa = max(1, round(appliedKg * 0.075))`), `:1594-1595`
  (`applyNutrients` with N only, residue scaled by the same mass).
- Why it matters: (a) phosphorus and potassium are dropped although the lot is
  an organic amendment and the manure path credits all three
  (`src/farmbench/engine/manure-application.ts:500-546` passes N/P/K to the same
  writer, `src/farmbench/engine/soil.ts:683-692`). (b) The applied mass tracks
  acres, and the result is labelled kg/ha without converting acres to hectares,
  so the per-hectare rate scales linearly with field size: 40 ac -> 3 kg/ha,
  160 ac -> 12 kg/ha, 1000 ac -> 75 kg/ha, from the same one-kg-per-acre dose.
  At 55c/lb N (`catalog/data/products/fertilizer.json` = ~121c/kg) a 160-acre
  application credits ~777 kg N-equivalent (12 kg/ha x 64.75 ha) from 160 kg of
  digestate worth 320c - economically exploitable and unbounded by field size.
- Exact fix: give the digestate lot an elemental analysis (kg N/P/K per kg,
  persisted at settlement) and compute each rate as `totalNutrientKg /
  (field.acres * 0.40468564)` kg/ha, capped by crop demand if desired; consume
  the lot proportionally to the nutrient mass actually applied. Do not scale a
  concentration by acreage, and apply the same area conversion to the residue
  credit.
- Positive regression: applying the same lot mass to a 40-ac and a 400-ac field
  yields the same kg/ha for each nutrient, and the sum of nutrients credited
  across applications equals the lot's analysis.
- Negative regression: a caller-supplied nutrient value is still ignored, and a
  zero mass or absent lot credits nothing.

---

## F3 (Medium) - `apply_digestate` mutates soil with no work order, operator, machine capacity or labour cost, and skips the manure winter/setback gates

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:382-421`,
  `src/farmbench/engine/diversified-enterprises.ts:1513-1625`.
- Why it matters: every other field amendment is a field operation bound to a
  machine/operator and, for lime, a spreader-gated work order (see
  `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` and
  `lat.md/crop-operations.md`). `apply_digestate` directly mutates soil with no
  capacity, operator, wage or fuel posting, so the nutrient and residue are free
  and can be applied daily across every field. It also has none of the winter
  spreading, setback or ground-condition gates the manure path enforces
  (`src/farmbench/engine/manure-application.ts:135-195`), so a digestate
  application is an ungated field mutation.
- Exact fix: create a spreader-gated work order (or book contractor/operator
  capacity and charge labour/fuel in the handler) before calling
  `applyNutrients`, and reuse the manure setback/winter gate helper with the
  digestate-specific parameters.
- Positive regression: applying without a spreader/operator is refused with a
  specific code and enabling tool; in a banned winter window the application is
  refused unless a state-issued variance exists.
- Negative regression: completing the work order applies the lot exactly once
  and posts one balanced labour/fuel entry.

---

## F4 (Low) - `settle_biogas_revenue` reports gross revenue and the coproduct as cents, discarding the engine's net figure

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:362-379` versus
  `src/farmbench/engine/diversified-enterprises.ts:1305`.
- Why it matters: the engine returns
  `revenueCents = annualRevenue - handlingCost` (998,500c at 150 head), but the
  handler overwrites `revenueCents` with the gross constant (1,000,000c) and adds
  `digestateCoproductCents` = 3,000c as if it were a gain, while cash actually
  fell by 4,500c for the coproduct. The engine's `digestateCostCents` and
  `digestateProductionCostCents` are still in `data`, so the information is
  present but the headline fields overstate the result by 4,500c.
- Exact fix: keep the engine's net `revenueCents` (or publish `grossRevenueCents`
  and `netRevenueCents` explicitly) and rename the coproduct field to
  `digestateInventoryBookedCents` with a note that it was paid for in cash.
- Positive regression: reported net equals
  `cashCents(after) - cashCents(before) + digestateValue`.
- Negative regression: a settlement whose handling cost exceeds revenue reports
  a negative net, not a positive gross.

---

## F5 (Low) - `get_enterprise_status` names the wrong enabling tool and publishes a settlement due day the engine does not enforce

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:505-543`
  (`:531` `settlementDueDay: 365`, `:539-542` enabling tool).
- Why it matters: `enablingTool` is `buy_livestock` whenever no digester exists,
  even when `gateMet` is true (the real next step is `build_digester` or a cash/
  power enabler), and it stays `settle_biogas_revenue` after the year is settled,
  which then answers `ALREADY_SETTLED`. `settlementDueDay: 365` is advisory
  only: `settleBiogasRevenue` has no due-day check (`diversified-enterprises.ts:1227-1232`).
- Exact fix: branch on `gateMet`, installed state and `lastSettledYearIndex`
  and return `build_digester`, `buy_livestock` or the next-year enabler; drop
  the due day or implement it in the engine.
- Positive regression: at 150 head with no digester the enabler is
  `build_digester`; after settlement it is a next-year/status enabler.
- Negative regression: at 50 head it remains `buy_livestock` with a 50-head
  shortfall.

---

## F6 (Low) - Power-export lien block hardcodes `release_lien` and runs before the no-export check

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:82-96` (`:92-95`),
  `:109-125`; `src/farmbench/engine/lender.ts:858-873`.
- Why it matters: `lienSaleGuard` distinguishes `pay_off_lien` (no payoff
  artifact yet) from `release_lien`, but `powerExportLienBlock` discards that
  answer and always returns `release_lien`. An agent sent to `release_lien`
  receives `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien`
  (`finance-credit.ts:927-936`), an extra hop of friction. The lien check also
  runs before the grid and zero-meter checks, so a pledged meter with no export
  answers `SALE_REQUIRES_LIEN_RELEASE` instead of `NO_POWER_EXPORT`.
- Exact fix: return `blocked.enablingTool ?? 'release_lien'` from the guard, and
  evaluate the lien gate after the quote reveals exportable kWh (or return both
  reasons).
- Positive regression: a pledged site without payoff returns `pay_off_lien`;
  after payoff it returns `release_lien`.
- Negative regression: an unpledged meter with zero kWh returns
  `NO_POWER_EXPORT`, not a lien block.

---

## F7 (Low) - Biogas settlement credits cash for the digestate without a funds check

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:1273-1300`.
- Why it matters: the digestate cost-basis and handling postings credit `cash`
  unconditionally. With pre-existing negative cash, or feedstock above ~100,000
  head (digestate cost 1c/kg x 10 kg/head > the 1,000,000c flat revenue), the
  farm is pushed further negative silently; no guard or enabling tool is
  returned. The 1,000,000c revenue credit posts first (`:1238-1254`), which
  bounds the practical severity.
- Exact fix: check `cashCents >= digestateValue + handlingCost` before the
  coproduct postings (or skip the coproduct when short) and return an explicit
  code with `enablingTool`.
- Positive regression: a settlement with insufficient cash returns a specific
  refusal and does not alter cash.
- Negative regression: with sufficient cash the digestate posts once and cash
  reconciles to the ledger.

---

## F8 (Low) - Advertised digester NAV delta is a horizon-ambiguous figure that omits the digestate cost

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:1035-1043`,
  surfaced at `:1090` and `:1200`, and in
  `src/farmbench/engine/observe-views.ts:1347-1356`.
- Why it matters: the helper now prices the 10% decommission liability (the
  older SM-03 omission is fixed) and returns `1,000,000 + 1,200,000 - 2,000,000
  - 200,000 = 0`. But immediate NAV after the build is -1,000,000c (structure
  1,200,000, cash -2,000,000, payable -200,000; `scoring.ts:824-830`,
  `:1575-1600`), and the true one-season delta at 150 head is -1,500c because
  the 4,500c digestate cost is omitted. The build result returns this number as
  `navDeltaCents` with no horizon label.
- Exact fix: subtract the digestate cost terms (or take them as arguments) and
  rename/label the field `oneSeasonNavDeltaCents`, or publish immediate and
  seasonal deltas separately.
- Positive regression: `navDeltaCents` equals `computeNav(after) - computeNav(before)`
  for the stated horizon, including obligations and the digestate cost.
- Negative regression: a state with an already-posted decommission payable must
  not have it counted twice.

---

## Summary

| id | severity | disposition |
|---|---|---|
| F1 | High | new in this run (id/lifecycle reuse) |
| F2 | High | re-derived; N-only and area scaling confirmed |
| F3 | Medium | re-derived (no labour/work order; winter gates) |
| F4 | Low | re-derived (gross overwrite) |
| F5 | Low | re-derived (status drift) |
| F6 | Low | new in this run (lien hint + ordering) |
| F7 | Low | re-derived (unchecked cash credits) |
| F8 | Low | re-derived; SM-03 omission fixed, residual cost omission remains |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
