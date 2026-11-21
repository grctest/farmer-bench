# Stage 7 — Sale and profit: wool, lamb, culls, and whether the year pays

## Intended behavior (design docs)

`sell_product` is livestock-only and normalises product aliases before settlement
(`lat.md/tool-catalog.md#Markets and logistics`, `lat.md/tool-plumbing.md#Livestock sales and processing`).
Prices and welfare premiums come from the market/catalog path and events
(`lat.md/events-markets.md#Markets and prices`, `lat.md/marketing-channels.md`).
Auction/processor capacity and withdrawal/residue gates bound sales
(`lat.md/livestock-systems.md#Movement, processing, and reportables`,
`lat.md/compliance-trade.md#Food safety`). The README warns the shipped 365-day
scripted driver is not reliably profitable across fixed seeds; this stage asks
whether the *sheep* branch can pay back feed, shearing labour and disease control.

## What works now

- FIXED (v1 F5): `sell_product wool` and the new genuine `lamb` lot both settle
  real cash. `speciesForLivestockProduct` resolves `wool` and `lamb` to `sheep`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts:50-72`); lots are
  consumed from `state.inventory`, a balanced `cash`/`inventory`/`livestock_sales`
  posting is made, reputation is updated and a welfare premium applies
  (`registry-livestock-sales.ts:141-158,296-311,409-531`).
- FIXED (v1 F5): a real lamb producer now exists. `process_livestock` consumes cull
  head and mints a catalog-priced inventory lot using
  `CULL_PRODUCT_BY_SPECIES.sheep = 'lamb'`
  (`src/farmbench/tools/registry/animal-care.ts:738-905`,
  `src/farmbench/engine/animal-enterprises.ts:29`). `collect` now refuses to relabel
  wool as lamb: only a species' daily output is collectable
  (`DAILY_COLLECT_PRODUCTS.sheep = ['wool']`, `src/farmbench/tools/livestock/registry-livestock.ts:150-183,478-488`),
  with `enablingTool:'process_livestock'` on rejection. A per-product unit seam
  (`productUnitsByProductId`) separates daily from cull/meat products
  (`registry-livestock.ts:163-201`, `lat.md/livestock-systems.md#Routine procedures`).
- FIXED (v1 F3): the buy→weigh→cull arbitrage is closed. Weigh defaults to
  `DEFAULT_CULL_WEIGHT_KG` (`src/farmbench/engine/herd-work.ts:184-186`), and both
  cull paths settle at catalog-derived value with caller price marks ignored
  (`src/farmbench/tools/registry/animal-care.ts` cull handler;
  `src/farmbench/tools/livestock/registry-livestock.ts:1082-1105,1130-1144`, which
  also enforces `arrivalStandstill`).
- `send_to_processing` supports sheep at a published per-head price and blocks
  quarantined herds (`src/farmbench/tools/registry/markets.ts`).

**Fixed-seed probe (seed 1):**
- Before any drench: `collect {product:'lamb'}` → `VALIDATION_ERROR` with
  `'product is not a daily collectable output of this herd'` and
  `enablingTool:'process_livestock'`. `process_livestock {headCount:2}` →
  `OK productId:'lamb', quantity:353 lb, valueCents:63540, priceSource:'catalog'`.
  `sell_product {product:'wool', quantity:20}` → `OK revenueCents 2405,
  welfareMultiplier 1.064`; `sell_product {product:'lamb', quantity:5}` →
  `OK revenueCents 958, residueTested:true`. Lamb and wool both settle cash.
- After a drench session the same operations returned `WITHDRAWAL_BLOCKED` with
  ~52–54 ticks remaining — the withdrawal gate is live (correct behavior).
- Cull-exploit attempt: buy 5 sheep ($1,250), schedule+weigh → `avgWeightKg 82`,
  `cull_livestock 5` → `payoutCents 126309` (~$1,263), i.e. roughly break-even
  instead of the v1 +$105,925. The economic exploit is gone.

## What is broken or missing now

1. **Processor daily capacity is not enforced at the tool boundary (F15, S3).**
   `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` and `processorDeliverySlots` are
   published (`src/farmbench/engine/livestock-processing.ts`) and documented, but
   `send_to_processing` (`src/farmbench/tools/registry/markets.ts`) checks only
   inventory and quarantine, not the daily head cap.
2. **Profitability is uncalibrated (cross-cutting, project-wide).** Even with the
   exploits closed, one 40-acre field and a modest wool clip do not reliably clear
   household draw, rent and feed; the reference loses ~$50k/yr on all fixed seeds and
   no profitability floor is enforced
   (`agent-readiness/implementation-status.md` "Remaining work",
   `lat.md/validity-evidence.md#Baselines`). There is no calibrated wool-quality or
   lamb-weight premium path that turns good husbandry into margin. This is an
   external-data/design decision, not a sheep-specific code bug.
3. **Withdrawal/residue divergence is not visible up front (N1).** Wool is absent
   from `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts:20`) so a
   drenched flock's wool settles untested, while `lamb` is tested; neither
   `sell_product`'s schema nor `manage_herd_work`'s result discloses this before the
   call. (The `sell_product` result does report `residueTested`.)
4. **Profit visibility is weak (F11).** `get_profit_levers` and observation
   opportunities list prerequisite tools but not sellable inventory lots, cull value
   basis, or which product is residue-gated; the agent must inspect raw state to
   price a sale (`src/farmbench/engine/profit-opportunities.ts`,
   `src/farmbench/engine/observe.ts:841-850`).
5. **Dual cull paths differ on standstill (N1 residual).** The dedicated
   `cull_livestock` tool (`src/farmbench/tools/registry/animal-care.ts:560`) does
   **not** call `arrivalStandstill`, while `manage_livestock action:'sell'`
   (`src/farmbench/tools/livestock/registry-livestock.ts:1130`) does. Both are
   economically safe post-F3, but the inconsistency is worth unifying.

## Exact fixes

- Enforce and report `processorDeliverySlots` in `send_to_processing`, returning
  remaining daily capacity (`src/farmbench/tools/registry/markets.ts`).
- Resolve fixed-cost/yield calibration with external agronomic/economic data and a
  profitability floor in `scripts/check-reference-year.ts`; add a calibrated
  wool-quality/lamb-weight premium path
  (`lat.md/validity-evidence.md#Baselines`). Out of scope for a local constant tweak.
- Publish per-product residue/withdrawal status in `manage_herd_work` and
  `sell_product` results and in `get_herd_status`; expose
  `withdrawalTicksRemaining` for the sheep herd
  (`src/farmbench/tools/registry/herd-work.ts:77-96`).
- Add sellable-lot, cull-value-basis and residue lines to `get_profit_levers` /
  observation opportunities (`src/farmbench/engine/profit-opportunities.ts`).
- Route the dedicated `cull_livestock` tool through the same standstill gate as
  `manage_livestock action:'sell'` (`src/farmbench/tools/registry/animal-care.ts:560`).

## Bottom line for the persona

With `--seed 1`, a sheep-only agent can now buy sheep, register detail, run chores
and drench, take exactly one wool clip, mint and sell a genuine lamb lot, and settle
both products for real cash across a 365-day season. The v1 blockers — duplicate
notice crash, un-expressible purchase schema, 500 kg cull arbitrage, double wool
credit and wool-relabelled-as-lamb — are all fixed and verified. Remaining issues
(hoof-trim dead end, guardian-dog chore, unreachable rotation gates, inverted
stocking sign, care/reserve split, thin orientation, inert skill/species gates,
display-only cold chain and uncalibrated profitability) degrade playability and
observability but do not block the loop. The narrow small-ruminant branch is now a
credible end-to-end tool-surface path, though not yet a polished, self-describing
benchmark persona.
