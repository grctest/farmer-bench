# Stage 6 — Value-added sales

## Scope

`sell_direct` and `sell_product` for `processed_*` lots, with `finishedGoodSaleGate`,
`finishedGoodPriceCentsPerKg`, `traceabilityComplete` and `finishedGoodSaleBlock`; verify all
outlets reject spoiled or untraceable goods and ignore caller prices.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Step | Public tool / action | Schema / registration | Availability | Handler → engine | Persisted state + invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Retail outlet | `sell_product` (order 52, `markets`, `M/A/E`) | generated schema; price keys filtered out and echoed in `ignoredArgs` | in `LIVESTOCK_ONLY_TOOLS` but exposed when processed inventory, lines or batches exist (`registry.ts:1096-1117`) | `sellFinishedGoodLot` | requires a live batch and `processedFromLotId`, `finishedGoodSaleGate`, `gradedLotSaleGate`, lien, `lotSettlementGuard` | `finishedGoodSaleGate` blocks spoiled (`EXPIRED_PRODUCT`) and untraceable (`TRACEABILITY_INCOMPLETE`) | `sellSpotLot` → cash/crop_sales; quantity reduced from lot | `src/farmbench/tools/registry/markets.ts:1372`, `:170` `sellFinishedGoodLot`; `src/farmbench/engine/value-added-processing.ts:211` `finishedGoodPriceCentsPerKg` | `source-verified` |
| Direct outlet | `sell_direct` (order 78, `markets`, `M/A/E`) | generated schema (`channel`, `crop`, `quantity`/`qty`, `lotId`); caller price/grade args echoed in `ignoredArgs` | no availability predicate; channel must be `direct` or `contract` | `sell_direct` → `settledLotPriceCents` → `sellSpotLot` | unit filter `candidate.unit === expectedUnit`; grade acceptance; `finishedGoodSaleGate`; cooling gate only for flower bunches | refusal objects carry `reason`, `settlementCents: 0`, `enablingTool` | posts cash/crop_sales; channel labour posted; capacity day-keyed | `src/farmbench/tools/registry/market-channels.ts:499`, `:916`, `src/farmbench/engine/market-sale-paths.ts:645` `settledLotPriceCents` | `source-verified` |
| Price authority | `finishedGoodPriceCentsPerKg` | — | — | register lookup by `processed_<kind>`; seller cannot set price | price is static per kind (not catalog) | `get_value_added_status` / observation publish the register price | paid price = register ± channel premium − flower grade haircut | `value-added-processing.ts:211`, `market-channels.ts:1298-1335` | `source-verified` |
| Flower grade pricing | `settledLotPriceCents` with `grade: florist_*` and `bookValueIsCostBasisOnly: true` | — | — | finished flower grades are read from the lot/`persistedFlowerSaleGrade`; grade discount applied to the quote; caller grade ignored | booked value stays accounting-only | response `grade` echoes the persisted grade | lower grade pays less | `market-channels.ts:1298-1335`, `src/farmbench/engine/grade-discounts.ts:63-66` | `source-verified` |
| Traceability gate | `traceabilityComplete` | — | — | true when the lot has `processedFromLotId` (or seed/origin) | lot lineage written at batch time | `get_lot_provenance` reports `traceable` | n/a | `src/farmbench/engine/food-safety.ts:463` | `source-verified` |
| Shared finished-good block | `finishedGoodSaleBlock` | — | — | returns `WITHDRAWAL_ACTIVE` / `TRACEABILITY_INCOMPLETE` / null from state | used by `get_food_safety_status` read | `w3-read-tools.ts:466` | n/a | `src/farmbench/engine/food-safety.ts:495` | `source-verified` |
| Alternate outlets | `donate` (food bank) | `community` tool | — | `sharedOutletLotBlock` + `finishedGoodSaleGate` before any transfer | same gates; a held/spoiled lot cannot leak into a gift | refusal code + recovery | no cash | `src/farmbench/engine/community.ts:432` | `source-verified` |

## Outlet matrix for a `processed_bouquet` lot (source-verified)

| Outlet | Accepts kg finished lot? | Gate | Note |
|---|---|---|---|
| `sell_product` (`product=processed_bouquet`) | Yes | full finished-good gate | pays flat register × flower grade haircut |
| `sell_direct` → `food_hub` / `direct_local` / `direct_csa` | Yes (no `capacity_unit`, finished-good bypass) | full gate + grade/capacity | tested in `tests/unit/engine/enh-bouquet-grade.test.ts` (channel `direct_local`) |
| `sell_direct` → `florist_direct` | **No** — `channelSaleUnit` returns `capacity_unit: 'bunch'` → `expectedUnit='bunch'`; the kg lot is filtered out → `INSUFFICIENT_INVENTORY` (or `UNIT_MISMATCH` when named) | **VA-11** | the channel the docs/observations point to |
| `sell_direct` → `flower_cull` | **No** — same bunch unit gate | **VA-11** | |
| `sell_direct` → `oil_crush` | No — `capacity_unit: 'lb'` | unit gate | n/a |
| `donate` | gated | finished-good gate | no cash |

## Notes and gaps

- `finishedGoodSaleGate` is enforced on `sell_product`, `sell_direct` and the community donation
  outlet, and it checks `batch.spoiled`, the effective expiry date, `traceabilityComplete`, and
  inherited withdrawal ticks; caller price/grade arguments are echoed as ignored.
- In `sell_direct`, an `EXPIRED_PRODUCT` refusal returns `enablingTool: 'get_food_safety_status'`
  and `TRACEABILITY_INCOMPLETE`/`WITHDRAWAL_ACTIVE` return `process_value_added_batch` — the wrong
  recovery tools (VA-13).
- `get_value_added_status.expectedRevenueCents` does not apply the flower grade haircut (VA-16).
- `settledLotPriceCents` for a finished flower lot passes `bookValueIsCostBasisOnly: true`, so the
  register quote (not the booked cost) is the payable basis; a cheap raw lot can therefore sell at
  the full register price if its grade is high.

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass — both tools are registered; `sell_product` becomes visible for value-added state |
| Reachable | Pass for `sell_product` and generic direct channels; **Fail** for the flower channels (VA-11) |
| Executed | Not runtime-probed |
| Effective | Pass — price/grade are state-derived, caller prices ignored, spoiled/untraceable blocked |
| Observable & recoverable | Partial — refusals carry codes and reasons, but the enabling tool is wrong on `sell_direct` (VA-13) |
| Settled & durable | Pass — cash/inventory post once through `sellSpotLot` |
| Repeatable & economical | Not assessed — no run |
