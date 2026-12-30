# Stage 2 — Sale gate

**Scope:** `lienSaleGuard` returns the release requirement at every asset sale
outlet, including aliases.

**Outcome: fully functional (source-verified).**

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | Sale outlets and the `record_lien_release` alias are provider-visible; `lienSaleGuard`/`lienSaleStatusForLot` are exported from `lender.ts`. |
| Reachable | pass | A pledged asset reaches the guard on every outlet that consumes it; an unpledged lot is never blocked (`pledgedSaleAllowed`, `lender.ts:1013`). |
| Executed | pass | Each outlet calls the one guard/query. `lienSaleGuard` (`lender.ts:912`) delegates to the private `lienSaleDecision` (`lender.ts:924`) used by `lienSaleStatusForLot` (`lender.ts:961`), so badge and refusal share one decision. |
| Effective | pass | A pledged id without a `lien_release:` marker is refused with `SALE_REQUIRES_LIEN_RELEASE`; a forged release argument does not exist (handler re-reads state). A caller cannot choose another id to launder a pledged lot through `fishLienSaleGuard` (derives from lots). |
| Observable and recoverable | pass | Refusal carries `code`, `reason` and `enablingTool` = `pay_off_lien` until a payoff is posted, then `release_lien` (`lienSaleDecision`, `lender.ts:924-945`). |
| Settled and durable | pass | The pledge/release markers are persisted in `programsState.applications`; the refusal is a pure read that never mutates state. |
| Repeatable and economical | pass | After `pay_off_lien` → `release_lien`, the guard allows the sale; a second release is a no-op (`recordLienRelease` short-circuits on an existing release). |

## Outlet coverage (current source)

| Outlet | Guard call site | Guard used |
|---|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts:228,447` | `lienSaleGuard` + `lotSettlementGuard` |
| `sell_direct` | `market-channels.ts:747,800,857,964,1108` | `lienSaleStatusForLot` + `lotSettlementGuard` |
| `sell_forage` / `sell_product` | `markets.ts:1208,1234,1466` | `lienSaleGuard` + `lotSettlementGuard` |
| `sell_perennial_fruit` | `perennial-blocks.ts:1183,1359` | `lienSaleStatusForLot` inside engine |
| `sell_machine` | `machinery.ts:1541,1547` | `lienSaleGuard` |
| `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` | `machinery-auction.ts:164,331,647` | `lienSaleGuard` |
| `sell_structure` | `structures.ts:258` | `lienSaleGuard` |
| `sell_land` | `leases.ts:1222` | `lienSaleGuard` |
| `sell_fish` | `crop-animal-expansion.ts:696` | `fishLienSaleGuard` |
| `sell_bulk_lot` | `manure.ts:91` | `lienSaleGuard` |
| `deliver_to_coop` | `community.ts:617` | `lotSettlementGuard` (lien on by default) |
| `donate` | `community.ts:1514` | `lotSettlementGuard` (lien on by default) |
| `schedule_delivery` | `logistics.ts:1564,1631` | `lienSaleStatusForLot` + `lotSettlementGuard` |
| `dispose_residue_failed_lot` | `food-safety-residue-lab.ts:556` | `lienSaleStatusForLot` |
| `settle_energy_contracts` / `sell_power_export` / `settle_power_export` | `diversification.ts:92,115` | `lienSaleGuard` on each energy site |

Assets that cannot be collateralized at all (e.g. automation assets, a
power-export meter, infrastructure retired with no cash outlet) carry no pledge
marker, so no guard is required.

## Evidence matrix

| Element | Trace |
|---|---|
| Public tools | all sell/deliver/donate outlets above; aliases `record_lien_release` (`finance-credit.ts:1735`) → `release_lien` |
| Handler | each outlet's `invoke`; shared `lotSettlementGuard` (`tools/settlement-guard.ts:56`) |
| Mutation | refusal is a pure read; release mutates `applications` only |
| Night caller | none — enforcement is tool-time |
| Observation | refusal data includes `code`, `reason`, `enablingTool`; lot badge via `lienSaleStatusForLot` |
| Ledger effect | none on refusal |
| Exact symbols | `lienSaleGuard` (`lender.ts:912`), `lienSaleDecision` (`lender.ts:924`), `lienSaleStatusForLot` (`lender.ts:961`), `fishLienSaleGuard` (`lender.ts:992`), `lotSettlementGuard` (`settlement-guard.ts:56`), `recordLienRelease` (`lender.ts:862`) |
| Evidence class | `source-verified` |

## Re-verification of F1

`deliver_to_coop` (`community.ts:516`) and `donate` (`community.ts:1415`) now
call `lotSettlementGuard` (default `lien: true`) before consuming inventory, and
that guard invokes `lienSaleGuard`. **F1 is closed in current source.**

