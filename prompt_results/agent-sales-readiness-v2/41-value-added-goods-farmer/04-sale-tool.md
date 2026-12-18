# Stage 4 — Sale tool: is `sellFinishedGoodLot` exposed, reachable and settled?

## What the docs promise

`lat.md/crop-operations.md` § *Value-added processing*: "`sell_direct` and `sell_product` accept
`processed_*` lots, price them from that register (caller prices are ignored), check spoilage, and
post the cash/crop-sales ledger entry; `sell_direct` guards by the resolved lot id, not the product
id, so a pledged lot needs a release." `lat.md/tool-domains.md` § *Registry groups* says
`sell_product` is also exposed for processed goods or value-added lines/batches on a farm without
livestock.

## What the code does

- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`:154-288`) is a **private**
  function, not exported and not a tool. The only caller is the `sell_product` entry
  (`:910-961`, order 52, phase `M/A/E`), which routes to it when
  `finishedGoodPriceCentsPerKg(product) !== undefined` (`:927`).
- Tool admission: `src/farmbench/tools/registry.ts#availableToolsForState` (`:1054-1078`) hides
  `sell_product` as a livestock-only tool unless `hasDomain(state, 'livestock')` **or**
  `hasValueAddedInventory` (processed inventory, lines or batches). The probe confirms
  `sellProduct_noHerdsWithLine: true`.
- The handler resolves a lot, applies buyer-standing blacklist, contract review, lien lock, both
  sale gates, then `sellSpotLot` with the register price marked state-derived
  (`:251-267`), and records the sale against the `elevator` counterparty (`:268-272`).
- `sell_direct` (`market-channels.ts:466-1385`) is the second outlet; it gates `processed_*` lots with
  `finishedGoodSaleGate` (`:876-894`) and settles through `settledLotPriceCents` (`:1204-1278`).

## What works

- Reachable without livestock: a line or a processed lot is enough.
- Settled to cash through the dispatcher: probe `sell_product` returned `OK`,
  `priceCentsPerKg 8500`, `revenueCents 112200`, `cashDelta 112200`, and the finished lot was removed.
- Buyer standing moved (`elevator` 50 → 52 via `recordBuyerSale` → `recordSaleReputation`).
- Lien guard is keyed on the resolved lot id (`:208-211`), so a pledged finished lot is refused.
- Caller price/grade never reach settlement (see [06-caller-price.md](06-caller-price.md)).

## What is broken or missing for an AI agent

1. **The only finished-good cash tool is `sell_product`, but nothing names it as the recovery for an
   expiry refusal.** `sellFinishedGoodLot` returns the bare `EXPIRED_PRODUCT` code with
   `data: { product, quantity }` (`:239-250`), while the alerts point at `sell_direct`
   (`observe-alerts.ts:2289`). The probe shows `sell_direct` is the worse-paying outlet
   ([03-price-helper.md](03-price-helper.md)).
2. **Line capital has no exit.** `sell_structure` refuses with `PRECONDITION_FAILED` and
   `enablingTool: 'decommission_processing_line'` (`structures.ts:77-83`), but no tool of that name
   is registered. The probe's dispatcher call returned `NOT_FOUND` (the canonical alias of
   `UNKNOWN_TOOL`, `tool-codes.ts:65`). `decommissionProcessingLine` (`:836-883`) has **no live
   caller** anywhere in `src/`. The same hole exists for post-harvest lines
   (`decommission_postharvest_line` vs `decommissionPostharvestLine`, `postharvest.ts:464`).
3. **Latent id collision in the only line writer.** `buildProcessingLine` mints
   `VAL-${kind}-${year}-${day}-${lines.length + 1}` (`:758`). With no removal path it is safe today;
   the moment a decommission tool lands, build → build → decommission → build can reuse a live
   structure id and fail the uniqueness invariant.
4. **`sell_product` silently ignores advertised arguments.** The finished branch never reads
   `unit` or `lotId`, and `ignoredArgs` only covers price/grade keys (`:942-947`), although both keys
   are advertised through `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1215-1217`,
   `:1273`) and tolerated in the default schema mode. An agent asking for `lb` is charged in the
   lot's kg, and an agent naming a lot may get another lot of the same product.
5. **Traceability refusal is relabelled.** `finishedGoodSaleGate`'s `TRACEABILITY_INCOMPLETE` is
   returned as `RESIDUE_REJECTED` (`:239-250`).

## Fixes

- Register `decommission_processing_line` (and the post-harvest twin) as real tools, or have
  `sell_structure` decommission the idle line itself; allocate line ids from a persisted high-water
  mark, not `lines.length`.
- Return `enablingTool: 'sell_product'` (or `dispose_expired_finished_good`) on an expiry refusal.
- Echo `unit` in `ignoredArgs` when supplied to the finished-good branch.
- Pass the block code through instead of mapping it to `RESIDUE_REJECTED`.
