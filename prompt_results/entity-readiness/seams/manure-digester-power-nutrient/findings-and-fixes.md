# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Runtime not re-probed. Counts: Critical 0 · High 1 · Medium 2 · Low 3.

---

## F1 (High) — Advertised digester NAV delta omits the booked decommission liability

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:927-933`
  (`digesterNavDeltaCents`), surfaced at `:981` and `:1080` and in
  `src/farmbench/engine/observe-views.ts:1268`.
- Why it matters: the helper returns
  `annualRevenue + round(capital*0.6) - capital = +200,000c` for a 2,000,000c
  digester. But `buildDigester` also credits `accounts_payable` by
  `capital*0.1 = 200,000c` (`:1013-1041`) and that payable is inside NAV
  obligations (`src/farmbench/engine/scoring.ts:1279`, `:1296-1304`). Immediate
  NAV after build is `-1,000,000c`; after one season's flat revenue it is ≈ 0.
  The published delta overstates the one-season result by 200,000c and the
  immediate result by 1,200,000c, so an agent is told the asset is
  value-accretive when it is not. This is the "SM-03 NAV-delta mismatch"
  caveat re-checked: still present.
- Exact fix: subtract the decommission share in the helper, e.g.
  `DIGESTER_ANNUAL_REVENUE_CENTS + Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) - DIGESTER_CAPITAL_CENTS - Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE)`,
  and derive it from the same constants `buildDigester` uses so the two cannot
  drift.
- Positive regression: build at 100 head, assert `navDeltaCents` equals
  `computeNav(after) - computeNav(before)` including obligations.
- Negative regression: a state with an already-posted decommission payable must
  not have it counted twice.

Re-verified (source-verified): `digesterNavDeltaCents` `diversified-enterprises.ts:927-933`
still omits the decommission share; the 10% liability posts to
`accounts_payable` at `:1013-1041`; `accounts_payable` is inside NAV
obligations at `scoring.ts:1274-1304` (`:1279`, `:1296-1298`). The structure
mark is 60% of capital at `diversified-enterprises.ts:1060-1070`.

---

## F2 (Medium) — Digestate nutrient hand-off is N-only and not area-normalised

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:1296-1300`.
- Why it matters: `applyNutrients(field.soil, { nitrogenKgHa })` credits only
  nitrogen, while the manure path credits N/P/K (`manure-application.ts:530-536`)
  and the prompt describes N/P/K. Moreover
  `nitrogenKgHa = max(1, round(appliedKg * 0.075))` with
  `appliedKg = min(lot.quantity, max(1, round(acres)))` (`:1263-1266`): because
  applied kg tracks acres, the *per-hectare* N rate grows with field size
  (100 ac → 8 kg/ha; 1000 ac → 75 kg/ha) instead of being a fixed rate. This can
  over-credit nitrogen on large fields and never credits P or K.
- Exact fix: derive an elemental analysis from the digestate lot (kg N/P/K per
  kg) and pass all three to `applyNutrients`, computing each as
  `totalNutrientKg / field.acres` converted to kg/ha; do not scale a
  concentration by acreage.
- Positive regression: applying the same lot mass to a 100-ac and a 1000-ac
  field yields the same kg/ha rate for each nutrient.
- Negative regression: a forged or absent lot cannot inject a caller-supplied
  nutrient value (the handler still ignores nutrient args).

Re-verified (source-verified): `diversified-enterprises.ts:1263-1266`
(`appliedKg` tracks acres), `:1296` (`max(1, round(appliedKg * 0.075))`),
`:1300-1301` (only `nitrogenKgHa` plus an acreage-scaled residue). The manure
path computes per-acre rates then converts to kg/ha and passes N/P/K at
`manure-application.ts:500-546`; the shared writer is `soil.ts:683-692`.
The residue credit (`appliedKg * 0.25`) has the same area-scaling defect.

---

## F3 (Medium) — Digestate application books no labour, operator or work order

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:385-420`,
  `src/farmbench/engine/diversified-enterprises.ts:1219-1327`.
- Why it matters: every other field operation is bound to a machine/operator and
  a work order (see `lat.md/crop-operations.md` and the lime/spray registries).
  `apply_digestate` directly mutates soil with no capacity, operator or labour
  cost, so an agent gets the nutrient and residue for free and can apply it
  repeatedly across days. The stage-gate rubric treats a mutation without a
  bound resource as a partial mechanic.
- Exact fix: create a spreader-gated work order (as `createLimeWorkOrder` does
  at `src/farmbench/tools/registry-work-order-lime.ts`) or book contractor/
  operator capacity and charge labour in the same handler before `applyNutrients`.
- Positive regression: applying without a spreader/operator is refused with a
  specific code and enabling tool.
- Negative regression: completing the work order applies the lot exactly once.

Re-verified (source-verified): the `apply_digestate` handler
`diversification.ts:385-420` calls `applyDigestate` directly, and
`diversified-enterprises.ts:1219-1327` books no work order, operator, machine
capacity or labour posting anywhere on the path.

---

## F4 (Low) — Settlement tool reports gross flat revenue and a NAV-neutral coproduct as gains

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:362-378` vs
  `src/farmbench/engine/diversified-enterprises.ts:1112-1180`.
- Why it matters: the engine result nets `revenueCents = annualRevenue - handlingCost`,
  but the handler overwrites `revenueCents` with the gross
  `DIGESTER_ANNUAL_REVENUE_CENTS`. `digestateCoproductCents` is reported as a gain
  though the value was paid out in cash (`:1148-1164`), so NAV is unchanged. An
  agent reading the tool output over-estimates net cash by
  `digestateValue + handlingCost`.
- Exact fix: report the engine's net figure (or both gross and net), and label
  the coproduct as inventory booked at cost rather than as profit.
- Positive regression: reported net equals `cashCents(after) - cashCents(before)`.
- Negative regression: a settlement whose handling cost exceeds revenue reports a
  negative net, not a positive gross.

Re-verified (source-verified): engine net at `diversified-enterprises.ts:1180`;
the handler overwrites `revenueCents` with the gross constant and labels the
inventory delta a coproduct gain at `diversification.ts:362-378` (`:373-376`).

---

## F5 (Low) — Status tool names `buy_livestock` as the enabler even when the herd gate is met

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/diversification.ts:539-542`.
- Why it matters: `enablingTool` is `buy_livestock` whenever no digester exists,
  regardless of `gateMet`. With head ≥ 100 the actual blocker is the build
  decision (or cash/power), so the disclosed next tool is wrong and can send an
  agent to buy unnecessary livestock.
- Exact fix: branch on `gateMet`/cash/power and return `build_digester` (or the
  specific cash/power enabler) when the herd gate is already met.
- Positive regression: at 150 head with no digester, `enablingTool` is
  `build_digester`.
- Negative regression: at 50 head it remains `buy_livestock` with a 50-head
  shortfall.

Re-verified (source-verified): `diversification.ts:539-542` still branches only on
`digester === undefined`, while `gateMet` is computed separately at `:525`.
Same root cause, additional manifestation: once the year is already settled
(`lastSettledYearIndex`, `:533`) the enabler still says `settle_biogas_revenue`,
which will answer `ALREADY_SETTLED`.

---

## F6 (Low) — Biogas settlement credits cash for digestate without a funds check

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/diversified-enterprises.ts:1148-1176`.
- Why it matters: the digestate cost-basis and handling postings credit `cash`
  unconditionally. With low cash the farm is pushed to a negative cash balance
  silently, and only the flat revenue is checked downstream. No guard or
  enabling tool is returned.
- Exact fix: check `cashCents >= digestateValue + handlingCost` before posting
  (or skip the coproduct when short) and return an explicit code with
  `enablingTool`.
- Positive regression: settlement with insufficient cash returns a specific
  refusal and does not alter cash.
- Negative regression: with sufficient cash the digestate posts once and cash
  reconciles to the ledger.

Re-verified (source-verified): cash credits at `diversified-enterprises.ts:1159-1161`
and `:1172-1174` have no sufficiency check. Precision note: the 1,000,000c revenue
credit posts first (`:1114-1130`), so negative cash needs extreme feedstock
(digestate cost 1c/kg x 10 kg/head exceeds revenue above ~100,000 head) or
pre-existing negative cash; severity stays Low.

## Enhancement pass summary

| id | disposition |
| --- | --- |
| F1 | Confirmed (High) - re-verified at `diversified-enterprises.ts:927-933`, `:1013-1041`, `scoring.ts:1274-1304` |
| F2 | Confirmed (Medium) - re-verified at `diversified-enterprises.ts:1263-1266`, `:1296-1301`, `manure-application.ts:500-546` |
| F3 | Confirmed (Medium) - re-verified at `diversification.ts:385-420`, `diversified-enterprises.ts:1219-1327` |
| F4 | Confirmed (Low) - re-verified at `diversification.ts:362-378`, `diversified-enterprises.ts:1180` |
| F5 | Confirmed (Low) - re-verified at `diversification.ts:525`, `:533`, `:539-542` |
| F6 | Confirmed (Low) - re-verified at `diversified-enterprises.ts:1148-1176`; practical bound noted |

Counts: 6 confirmed / 0 corrected / 0 invalidated / 0 superseded / 0 new.
Runtime was not re-probed; all claims above are source-verified.
