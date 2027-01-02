# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/finance-08-flower-enterprise-budget.md` (entity:
`flower_enterprise_budget`). Evidence in this document is **source-verified**
unless a row says otherwise; no runtime dispatcher probe was executed.

Prior IDs FBE-02/FBE-04 (helpers present, no live caller), FBE-07/08/09
(cost stack, demand cap, lien) were cross-checked against today's source and
are retained where still open. FBE-03, FBE-05 and FBE-06 are resolved by current
source and are not re-opened.

## Summary

| Id | Severity | Status | Finding |
|---|---|---|---|
| FBE-07 | High | open | Flower enterprise cost stack omits seed/plug, fertility, cutter hire/machinery and grading line costs |
| FBE-08 | High | open | Annual florist demand cap bypassed by `sell_direct` / finished-good outlets |
| FBE-09 | High | open | `settleFloristDemand` skips the lien and shared lot-settlement guards |
| FBE-10 | Medium | open | Partial settlement re-grades leftovers to cull with no ledger write-down; culled bunches not in cull share |
| FBE-11 | Medium | open | Budget components not year-scoped (revenue memo-matched, cooler build capex counted, prior-year cost leakage) |
| FBE-12 | Medium | open | Observation lacks per-cut revenue/cost rows |
| FBE-13 | Medium | open | Grading-line (`flower_grading`) costs/premium not attributed to the flower margin |
| FBE-14 | Low | open | `cropSaleRedirectFor` sends raw flower lots to `sell_spot` (which rejects them) and omits `settle_florist_demand` |
| FBE-15 | Low | open | `settleFloristDemand` returns OK with zero sold and writes the once-key when the market price is absent |
| FBE-16 | Low | open | `SALE_REQUIRES_LIEN_RELEASE` is a member of `ERROR_CODES`, not a named export at the cited anchor |

Resolved / not re-reported: FBE-03 (margin publication — live via
`flowerEnterpriseObservation` in `buildObservation`), FBE-05 (cooler counted
once in `computeNav`), FBE-06 (florist demand cap live in
`floristDemandCapBunches`/`settleFloristDemand`).

Prior FBE-02/FBE-04 ("helpers exist but have no live caller; cost stack
incomplete") were re-checked against today's source: the live paths named in
this report (`postFlowerCutLabour`, `flowerCoolerCapacityGate`,
`processValueAddedBatch`, `disposeFlowerLot`, `settleFloristDemand`) now have
callers, and the remaining "cost stack is incomplete" caveat is recorded as
**FBE-07** (plus FBE-10/FBE-13). No separate FBE-02/FBE-04 defect is asserted
beyond those rows.

---

## FBE-07 (High) — Incomplete flower enterprise cost stack

**Evidence:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`
builds `costStack` from `labour`, `cooler`, `packing`, `cullLoss` only. The live
ledger has seed (`seed` debit at planting), fertilizer input, machine lease/fuel
and `flower_grading` post-harvest costs, none of which are attributed to the crop
margin. `marginCents = revenueCents - costCents` therefore overstates enterprise
profit.

**Fix (exact):** in `flowerEnterpriseBudget` add lines
`'seed' | 'fertilizer' | 'machinery' | 'grading'` to `FlowerCostProvenance`
(`flower-enterprise.ts`), each populated from year-scoped ledger postings
matched to the crop (structural metadata or memo + year), with the posting ids
as provenance. Keep the sum invariant `costCents === costStack.reduce(...)`
and add the new lines to `FlowerCostProvenance['line']`. If a cost cannot be
attributed per crop, allocate it deterministically (as the cooler pool already
does) and disclose the allocation.

**Positive regression:** a state with seed, N and a `flower_cutter` lease plus
one cut/sale reports `marginCents` equal to `revenueCents − (labour + cooler +
packing + cull + seed + fertilizer + machinery + grading)`, with every line
naming real ledger posting ids.

**Negative regression:** an enterprise with a paid seed order and fertilization
but no revenue reports negative `marginCents` (not zero/labour-only); a caller
cannot zero a cost by omitting an argument.

## FBE-08 (High) — Demand cap bypassed at other flower outlets

**Evidence:** the annual florist cap is seeded at 120–480 bunches per crop/year
(`FLORIST_DEMAND_MIN_BUNCHES`/`MAX_BUNCHES`) and enforced only in
`settleFloristDemand` (`CAPACITY_EXCEEDED` + `flowerDemand.settlements`).
`sell_direct` (`market-channels.ts`) accepts `florist_direct` (18% premium,
2,400 bunches/day) and `flower_cull` (900/day) without consulting
`flowerDemandHeadroom`, and finished-good outlets sell `processed_*` without the
cap. A buyer therefore sells far above the seeded demand.

**Fix (exact):** in `src/farmbench/tools/registry/market-channels.ts` `sell_direct`
(and the finished-flower outlet if applicable), before any `sellSpotLot` call
for a flower lot/crop, compute `flowerDemandHeadroom(state, crop, yearIndex)`.
Refuse with `CAPACITY_EXCEEDED` when `quantity > headroomBunches`; after a
successful sale append `{ key, cropId, yearIndex, day, soldBunches, culledBunches: 0,
revenueCents }` to `extendedSystems.flowerDemand.settlements` (or delegate the
sale to `settleFloristDemand`). Keep daily channel capacity as a second,
stricter gate. Also expose the cap in the direct-channel's `CAPACITY_EXCEEDED`
data (`capBunches`, `headroomBunches`, enabling tool).

**Positive regression:** a `sell_direct` sale of `florist_direct` above the
remaining annual cap returns `CAPACITY_EXCEEDED` and leaves state unchanged;
a sale within headroom succeeds and lowers `headroomBunches` exactly once.

**Negative regression:** a second same-day sale on `florist_direct` after the
annual cap is exhausted is refused; total sold bunches across
`settle_florist_demand` and `sell_direct` never exceed `demandCapBunches`.

## FBE-09 (High) — Lien and settlement guards skipped by `settleFloristDemand`

**Evidence:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
filters lots by product/unit/grade/cooler and then posts cash directly. It never
calls `lienSaleStatusForLot`/`lienSaleGuard`, `lotSettlementGuard` or
`gradedLotSettlementBlock`. `sell_direct` does enforce the lien gate and returns
`SALE_REQUIRES_LIEN_RELEASE`, so a pledged flower lot can be sold to cash only
through the florist demand path.

**Fix (exact):** in `settleFloristDemand`, before selecting/pricing lots, for
each candidate sold lot run `lienSaleStatusForLot(state, lot.id)`; if
`saleBlocked`, return `{ ok: false, code: 'SALE_REQUIRES_LIEN_RELEASE', state,
data: { …headroom, enablingTool: lien.enablingTool } }` without mutation. Add the
shared `lotSettlementGuard`/graded-lot/withdrawal checks used by `sell_direct`
(`market-channels.ts`) and map refusals to specific codes.

**Positive regression:** an unpledged held flower lot settles and posts once; a
pledged lot with no release returns `SALE_REQUIRES_LIEN_RELEASE`, state identity
preserved, and `pay_off_lien`/`release_lien` is named.

**Negative regression:** after `pay_off_lien`/`release_lien`, the same lot
settles once; a pledged lot cannot be sold through `settle_florist_demand` even
when the cooler/grade gates pass.

## FBE-10 (Medium) — Cull re-grade has no write-down; cull share omits settled culls

**Evidence:** in `settleFloristDemand`, a partially taken lot's leftover is
rewritten to `grade: 'cull'` with the original `valueCents` unchanged and no
ledger entry; no disposal cost is charged. `cullSharePct` in
`flowerEnterpriseBudget` counts only current inventory cull lots, not
`flowerDemand.settlements[].culledBunches`.

**Fix (exact):** in `settleFloristDemand` after computing `culledBunches`, post
a cull write-down/loss entry (or call `disposeFlowerLot` for the leftover) and
reduce `valueCents` to the cull value; add `culledBunches` from all settlements
for the crop/year into `cullBunches`/`cullSharePct`. Update the budget's
`cullLossCents` to include the write-down.

**Positive regression:** selling part of a lot logs a cull loss ledger line,
reduces the lot value, and `cullSharePct` equals (inventory cull + settled cull)
/ (bunches on hand + cull).

**Negative regression:** a fully sold lot has no cull loss; a cull lot cannot
book grade-a revenue; partial settlement cannot leave a stale high `valueCents`
in NAV.

## FBE-11 (Medium) — Enterprise budget is not year-scoped; cooler capex double-signalled

**Evidence:** `flowerEnterpriseBudget` accepts `yearIndex`, but
`cropRevenueCents`, `coolerPostings`, `cullLossPostings` and
`flowerCoolerAllocation` have no year filter; revenue is identified only by a
memo suffix `: <cropId>`. `coolerPostings` also includes `Build flower cooler`
(400,000c capital), so the enterprise operating cost includes capex while
`computeNav` also carries the cooler asset.

**Fix (exact):** store structured attribution (cropId/yearIndex) on flower
ledger postings or match the `Florist sale <year>/<day>: <crop>` and
`Flower cooler <id> ... <year>/<day>` patterns with explicit year filters; make
`flowerCoolerAllocation` year-scoped; exclude `Build flower cooler` from the
operating cost stack (or expose a separate `capitalCents` line with clear
labelling) so the margin and NAV do not count the same money twice.

**Positive regression:** a year-2 budget counts only year-2 revenue, cooler
operating cost and cull disposal; the build-year capex appears once (either in
capital or NAV, not both).

**Negative regression:** a sale memo with a different suffix cannot be counted
twice; a prior-year disposal does not reduce this year's margin.

## FBE-12 (Medium) — No per-cut revenue/cost rows in observation

**Evidence:** `flowerEnterpriseObservation` publishes only per-crop totals plus
`cutCount` and `costPerCutCents`; there is no transaction-level per-cut revenue,
bunch or margin row, so an agent cannot verify which cut earned or lost money.

**Fix (exact):** extend `FlowerEnterpriseBudget` with
`cuts: readonly { cut: number; bunches: number; revenueCents: number; costCents: number }[]`,
derived from `flowerCutLabour.postings` (cut number), harvest lots/summaries
(bunches) and matched sale/cost postings; include it in `flowerEnterpriseObservation`
and `get_flower_enterprise_budget`. The observation then satisfies the per-cut
auditability bar in `observe.ts#buildObservation`.

**Positive regression:** four cuts produce four rows whose revenue and cost sums
equal the crop totals.

**Negative regression:** an unsold cut still shows its labour/cooler cost and
zero revenue; no row invents a sale price.

## FBE-13 (Medium) — Grading-line costs and value-premium attribution

**Evidence:** `postharvest.ts#POSTHARVEST_LINES.flower_grading` posts labour and
energy to `labor`/`utilities`, but `flowerEnterpriseBudget` never reads
`Post-harvest ...` postings. The 15% grading value premium is posted to
`other_income` (inventory debit / other_income credit), while flower revenue is
read only from `crop_sales`. The grading asset itself is counted in NAV through
`structures`.

**Fix (exact):** attribute `Post-harvest <label>: <lotId>` ledger lines to the
flower crop/year in `flowerEnterpriseBudget` as the `grading` cost line, and
recognise the realised grading premium through `crop_sales` (or include a
clearly labelled `gradingValueCents` revenue line when the premium is realised on
sale). Keep the asset in NAV once.

**Positive regression:** a graded-then-sold lot shows grading cost and the
premium in the flower margin; the sum reconciles to the ledger.

**Negative regression:** a lot that is graded but not sold shows grading cost
and no revenue; the premium is never counted twice (not both in `other_income`
and flower revenue).

## FBE-14 (Low) — Raw flower redirect points at a rejecting outlet

**Evidence:** `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
returns `['sell_spot', 'sell_direct']` for a non-bushel flower lot, but
`sell_spot` rejects ornamentals with `NON_BUSHEL_LOT`; it omits
`settle_florist_demand`.

**Fix:** in `cropSaleRedirectFor`, when `isFlowerCropId(product)` and the lot
unit is `bunch`, return `['settle_florist_demand', 'sell_direct']` (and, for
cull grade, `['sell_direct']` with the `flower_cull` channel).

**Positive regression:** calling `sell_product` on a raw flower lot returns a
redirect the agent can actually follow to a successful sale.

**Negative regression:** the redirect never advertises `sell_spot` or
`settle_elevator` for a bunch lot.

## FBE-15 (Low) — Zero-price market settles OK and locks the once-key

**Evidence:** `settleFloristDemand` uses `unitPriceCents = state.market ===
undefined ? 0 : marketPriceForLot(...)`. With a zero quote, every lot's
`settledLotPriceCents` returns a refusal and is skipped, so `soldBunches` and
`revenueCents` are 0; the function still appends a settlement record with the
once-key and returns `OK`, blocking a later same-day retry.

**Fix:** if `takePrices.length === 0`, return a specific refusal (`UNPRICED_CROP`
or `QUALITY_REFUSED` with the pricing reason) before writing the settlement row;
only write the once-key when at least one bunch settled.

**Positive regression:** a state without a flower quote returns a refusal and a
later market repricing can still settle the same day.

**Negative regression:** a genuine sale still writes the once-key and a repeat
returns `ALREADY_SETTLED`.

## FBE-16 (Low) — Anchor/export drift on `SALE_REQUIRES_LIEN_RELEASE`

**Evidence:** `src/farmbench/core/errors.ts` defines
`SALE_REQUIRES_LIEN_RELEASE` as an element of `ERROR_CODES` and a key of
`ERROR_MESSAGES`; it is not a separately named export. The audit prompt cites it
as `#SALE_REQUIRES_LIEN_RELEASE`.

**Fix:** export a named constant (e.g. `export const SALE_REQUIRES_LIEN_RELEASE
= 'SALE_REQUIRES_LIEN_RELEASE' as const;`) or correct the documentation anchor;
no behavioural change.

**Positive regression:** the named constant equals the string in `ERROR_CODES`.

**Negative regression:** the error code union still accepts the literal and no
second code is introduced.

---

## Implementation status (2027-01-01)

All findings were re-checked against the current tree before editing; some
cost-stack lines (seed, fertilizer, field machinery, cutter purchase,
postharvest cost) had already been added by earlier work. The remaining gaps
were implemented at the root cause and covered by
`tests/unit/engine/flower-enterprise-budget-entity.test.ts` (unless noted) plus
the existing flower suites. Files changed:
`src/farmbench/engine/flower-enterprise.ts`,
`src/farmbench/engine/postharvest.ts`,
`src/farmbench/engine/crop-completion.ts`,
`src/farmbench/tools/registry/market-channels.ts`,
`src/farmbench/tools/registry/market-sale-redirect.ts`,
`src/farmbench/core/errors.ts`,
`tests/unit/engine/enh-flower-cost-stack.test.ts`,
`tests/unit/engine/flower-enterprise-budget-entity.test.ts`, and
`lat.md/flowers.md` + `lat.md/marketing-channels.md`.

| Id | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| FBE-07 | High | Implemented and verified | `flower-enterprise.ts#flowerEnterpriseBudget` (seed, fertilizer, machinery, cutter purchase + `Equipment lease flower_cutter`, postharvest, transplants, protected, irrigation, pollination lines) | `flower-enterprise-budget-entity.test.ts` FBE-07 lease case; `cut-flowers-entity-readiness.test.ts` CF-12; `enh-flower-cost-stack.test.ts` |
| FBE-08 | High | Implemented and verified | `market-channels.ts#sell_direct` (`flowerDirectDemandBunchEquivalents`, `CAPACITY_EXCEEDED`, `flowerDemand.settlements` record) | `flower-enterprise-budget-entity.test.ts` FBE-08 (cap refusal + headroom consumption); `flower-demand.test.ts` |
| FBE-09 | High | Implemented and verified | `flower-enterprise.ts#settleFloristDemand` (lien via `lienSaleStatusForLot`, `gradedLotSaleGate`, `lotFoodSafetyBlock`, `storagePestBuyerGate`) | `flower-enterprise-budget-entity.test.ts` FBE-09 (pledged refusal, unpledged settle) |
| FBE-10 | Medium | Implemented and verified | `flower-enterprise.ts#flowerEnterpriseBudget` (cull share includes settled culls; leftover books scaled value, grade preserved) | `flower-enterprise-budget-entity.test.ts` FBE-10; `cut-flowers-entity-readiness.test.ts` CF-05 |
| FBE-11 | Medium | Implemented and verified | `flower-enterprise.ts` year-scoped sale/cooler/cull helpers; cooler build capex excluded from operating cost | `enh-flower-cost-stack.test.ts` (capex exclusion); FBE-13/10 tests |
| FBE-12 | Medium | Implemented and verified | `flowerEnterpriseBudget.cuts` rows; `crop-completion.ts` stamps `cutNumber` on whole-field flower lots; `flowerEnterpriseObservation` publishes rows by crop | `flower-enterprise-budget-entity.test.ts` FBE-12 |
| FBE-13 | Medium | Implemented and verified | `postharvest.ts` posting carries `enterpriseId`; `flowerEnterpriseBudget.postharvestCents` + `gradingValueCents`; margin adds grading value | `flower-enterprise-budget-entity.test.ts` FBE-13; `high-input-flower-farmer` F-10 |
| FBE-14 | Low | Implemented and verified | `market-sale-redirect.ts#cropSaleRedirectFor` flower bunch/cull branch, optional `channel` | `flower-enterprise-budget-entity.test.ts` FBE-14 |
| FBE-15 | Low | Implemented and verified | `settleFloristDemand` refuses unpriced market (`UNPRICED_CROP`) and empty take before once-key write | `flower-enterprise-budget-entity.test.ts` FBE-15; `flower-demand.test.ts` |
| FBE-16 | Low | Implemented and verified | `core/errors.ts#SALE_REQUIRES_LIEN_RELEASE` named export | `flower-enterprise-budget-entity.test.ts` FBE-16 |

Intentional behavior changes:
- The cooler build capital debit (400,000c) is no longer part of the annual
  enterprise operating cost; it remains in NAV.
- `sell_direct` on flower bunches (and finished flower goods, converted to
  bunch equivalents) now charges the same crop-day demand headroom as
  `settle_florist_demand`; exceeding it returns `CAPACITY_EXCEEDED`.
- `settle_florist_demand` now refuses pledged/held/unpriced lots before any
  mutation.
- Per-cut `cuts` rows and `gradingValueCents` are additive fields on the
  budget/observation payload.

Unrelated pre-existing failures observed in the tree (not caused by these
edits and not in this report's scope): `tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts`
F-07 (cooler split count) and F-09 (specialty contract headroom) fail on the
current shared tree.

