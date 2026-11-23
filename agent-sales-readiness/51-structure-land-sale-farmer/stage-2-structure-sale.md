# Stage 2 — Structure sale

The persona's first intended action is to sell a structure and realize the NAV structures bucket. **There is no such tool.** A search of every `name:` in `src/farmbench/tools/**` yields only crop, livestock, machinery and land sale tools; the structure surface is read (`get_structure_status`), repair (`repair_structure`) and construction (`build_protected_structure`). This is the central break in the loop and the reason the verdict is Not agent-ready.

## What works

- Structure value is a real, persisted state field: the six starting structures carry `resaleValueCents` (`src/farmbench/engine/scenario.ts:57-106`), and `collectRawSums` aggregates them into NAV (`scoring.ts:343-346`). [[lat.md/scoring#NAV and outcomes]]
- Structures can be **created** through public tools — e.g. `build_protected_structure` (`src/farmbench/tools/registry/crop-animal-expansion.ts:142`), value-added lines (`src/farmbench/engine/value-added-processing.ts:266-311`), fish ponds (`animal-enterprises.ts:367-432`) — so the bucket is not static by construction.
- Structures can be damaged and repaired with real consequences: `applyStructureDamage` writes down `resaleValueCents` (`src/farmbench/engine/infrastructure-assets.ts:369-408`), and `repair_structure` restores condition at resale-proportional cost (`src/farmbench/tools/registry/machinery-repair.ts:280-337`); monthly wear moves condition (`src/farmbench/engine/finance/household-night.ts:13-26`). [[lat.md/machinery-labor#Machinery wear]]
- `get_structure_status` exposes each structure's `resaleValueCents` to the agent (`infrastructure.ts:221-245`).

## What is broken or missing for an AI agent

- **F-01 — no dispatcher route realizes structure value.** Grep across `src/farmbench/tools` for `sell_*`/auction/liquidate/dispose finds `sell_spot`, `sell_forage`, `sell_product`, `sell_perennial_fruit`, `sell_fish`, `sell_direct`, `sell_bulk_lot`, `sell_machine` (`machinery.ts:477`) and `sell_land` (`leases.ts:300`) — no structure variant. `sell_product` is livestock-only, so a structure cannot be routed through it either. [[lat.md/tool-catalog#Markets and logistics]]
- **F-01 — the NAV structures bucket has no exit.** `collectRawSums` sums `state.structures[].resaleValueCents` (`scoring.ts:343-346`) and `assembleNav` applies the 0.5 forced-liquidation haircut (`:408`, `:500`), but no handler ever removes a structure from state and credits cash/receivables, so neither the holding mark nor the liquidation basis corresponds to an obtainable price.
- **F-06 — the only affordance is repair.** `get_structure_status` advertises `enablingTool: 'repair_structure'` (`infrastructure.ts:242`); the agent is told to spend money maintaining an asset it can never sell.
- **Probe/artifact:** the seed-1 run shows `structures: 6500000` at both opening and terminal score, i.e. the reference year never realizes a single cent of the bucket; `docs/reference/scripted-year-baseline.json` has no structure-sale field.

## How to fix

- Add a `sell_structure` tool in a structure-owning registry group (e.g. `machinery-repair.ts` or a new `structures.ts`), registered once in `registry.ts` alongside the existing groups. Require `structureId`, reject a structure bound to an active work order (mirror `boundMachineIds` at `machinery.ts:492-498`), and derive the quote from engine state — `fullResaleValueCents ?? resaleValueCents` scaled by `condition`, net of a published commission (`auctionSettlement`, `machinery.ts:504`). **Do not accept a caller-supplied price.**
- Post a balanced ledger entry (cash debit, structures credit, `other_income` for any gain) and remove the structure from `state.structures`, so `collectRawSums` drops the bucket and cash rises together.
- Publish a `structure_sale` opportunity with `enablingTool: 'sell_structure'`, expose `saleBlockedReason` in `get_structure_status`, and add a seed-1 integration test asserting cash and NAV change by the engine quote after a sale.

## Evidence

Source-verified tool-name scan across `src/farmbench/tools/**`; `scenario.ts:57-106`; `scoring.ts:343-346,408,477-482,500`; `infrastructure.ts:221-245`; `machinery-repair.ts:280-337`; `machinery.ts:477-521`; `infrastructure-assets.ts:369-408`; `value-added-processing.ts:266-311`. Seed-1 probe (successful, see README) reported opening and terminal structures both 6,500,000. [[lat.md/machinery-labor#Acquisition and auctions]]
