# Stage 8 — Profit and repeatability

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **not functional for the persona's economics; technical support partial.**
The accounting chain is real (ledger, payroll, budget, NAV), but the cut loop cannot settle at
opening scale (SL-01), there is no flower NAV line (SL-08), and the cost basis is missing a
per-unit line (SL-09). Economic viability is **not verifiable** from source alone.

## Evidence matrix

| Element | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` | balanced double entry; all labour, PPE, payroll, comp, fines and sales post here | source-verified |
| Cash sync | `finance.cashCents = accountBalanceCents(ledger, 'cash')` in every handler that posts | cash cannot drift from the ledger | source-verified |
| Cost reconciliation | `flower-enterprise.ts#flowerEnterpriseBudget` | revenue (settled bunch sales) vs `labour/cooler/packing/cullLoss`, `marginCents`, `costPerCutCents`, `cullSharePct` | source-verified |
| Sales | `market-channels.ts#sell_direct`, `diversification.ts#settle_florist_demand` | `cash` debit / `crop_sales` credit | source-verified |
| Labour | `pay_payroll` → `labor`/`cash`, `insurance`/`cash` comp premium | accrued at cut, payable at Night, paid once | source-verified |
| PPE | `buy_ppe` → `equipment`/`cash` | expensed at purchase (no stock NAV line) | source-verified |
| NPC adjustment | `scoring.ts#scoreFarmRun` → `computeNav` + `npcCapacityNavAdjustmentCents` | NAV marks on holding and forced-liquidation bases | source-verified |
| Flower NAV | — | **no `flower` bucket** in `scoring.ts` or `state/nav.ts`; flower lots ride shared `inventory`, stands ride `growingCropValueCents`, the cooler rides the shared structure bucket (**SL-08**, FF-05) | source-verified |
| Year boundary | `flowerCutPostingKey(crop, yearIndex, cut, scope)`; `flowerCutCycleForYear`; `advanceFlowerEnterpriseNight` | cut counter is per crop year; postings and demand settlements are year-keyed; `flowerCutPostingKey` does not collide across years | source-verified |
| Repeat cycle | `cut_flowers` planting window Apr 1–May 20; four cut windows Jun–Sep; annual stand | a second season needs a new planting and new cutting state | source-verified |
| Deadlines | `namedDeadlines` / `observe-alerts` | labour filings, payroll, safety inspection are deadline-tracked; the cut window closing is **not** | source-verified |

## Source-derived economics (no runtime claim)

- One 20-acre zone at the catalog `12,000 bunch/ac` ceiling and 4 cuts ⇒ ≈3,000 bunch/ac per
  cut before quality factors, i.e. tens of thousands of bunches per cut.
- The `florist_direct` channel sells at most 2,400 bunches/day; `settle_florist_demand` adds
  only a seed-derived 120–480 bunches per year; `flower_cull` takes 900 bunches/day.
- The single buildable cooler holds 2,400 bunches (`FLOWER_COOLER_BUILD_SPEC.capacityBunches`,
  `FLOWER_COOLER_CAPITAL_CENTS = 400,000`) and `build_structure` refuses a second cooler
  (`DUPLICATE_STRUCTURE`), while `hold_flowers` requires the whole lot to fit
  (`flowerCoolerCapacityGate`) — so even after the cut is fixed, a normal cut cannot be held or
  sold (SL-10 / FF-06).
- Labour for a 20-acre cut at the fixed 12 h/ac cap is 24 h × wage (e.g. 2,000c/h → 48,000c) vs
  the `handHarvestLabourRequirementForCrop` disclosed 48,000c/ac (×20 = 960,000c) — a 20× gap in
  the two published authorities (`FLOWER_CUT_HOURS_PER_ACRE` vs `HAND_HARVEST_LABOUR`).
- Nothing on the path shows a positive margin at the opening scale; without a 365-day probe no
  persona profitability claim is made.

## Technical vs economic separation

- **Technical support** (handler wiring, ledger posting, budget reconciliation, enforcement
  gates): present but blocked by SL-01 (cut cannot settle), SL-02/SL-03 (crew model mismatch),
  SL-07 (no skill effect).
- **Economic viability**: not established; the cut-volume vs cooler/demand/price arithmetic is
  source-derived only and points against viability at the opening scale.

## Repeatability

- The cut counter, posting key, demand settlement and budget are all year-keyed, so a second
  season is set up to be independent of the first.
- The blockers above are deterministic and repeat on every season (they are geometry/rate
  constants, not random draws).
- Runtime: **not re-probed**; a fixed-seed 365-day run remains the only way to prove terminal
  state and profitability.
