# 10. Resale, auction and NAV.

## Scope

At condition 80 the tank resales for 300000c and at condition 70 the water system for 500000c, but real disposal prices actual condition. Verify `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of a sell action, price comes from source truth not a caller label, cash and NAV post once, a damaged or flooded utility is worth less, disposal removes the asset and any remaining inventory, and `scoreFarmRun` counts both assets.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Condition-priced structure sale | `sell_structure` → `structureSaleGrossCents` → `structureResaleValueAtCondition` → `resaleValueAtCondition` | source-verified | Passes |
| Opening sale quote at condition | `resaleValueAtCondition` in-process: 300000 tank, 500000 water | in-process source evaluation | Passes |
| Price capped by recorded basis, not caller label | `structureSaleBasisCents` = min(cost basis, full basis); `structureSaleGrossCents` caps gross; price-like args echoed in `ignoredArgs` | source-verified | Passes; a caller cannot set the price |
| Commission + transport | `auctionSettlement` with `AUCTION_COMMISSION_RATE` (3%) and `AUCTION_TRANSPORT_CENTS` (15000) | source-verified | Passes. Tank net 276000; water net 470000 |
| `auctionRealisedGrossCents` live caller | `src/farmbench/tools/registry/machinery-auction.ts:70` (machine auctions) | source-verified | Passes for machines; structures do **not** use it (they use `auctionSettlement`) |
| Cash and NAV post once | `sell_structure` posts one balanced cash/structures/other_income/losses entry and removes the structure from `state.structures` | source-verified | Passes |
| Damaged/flooded utility worth less | `applyStructureConditionWrite` recomputes resale from the stable basis; sale quotes the current condition | source-verified | Passes |
| Disposal removes remaining inventory | `structureInUse` refuses while diesel is stored in `fuel_tank` or while a diesel delivery is pending; `water_system` refused while any herd > 0; linked infrastructure asset and pond seams are retired | source-verified | Passes (safe refusal rather than untracked inventory) |
| Sell removes the asset and clears references | `structures.filter`, `housingId`/`layUpStructureId` cleanup, `clearProtectedStructureSeams` | source-verified | Passes |
| `scoreFarmRun` counts both assets | `computeNav` sums `structureNavBasisCents` + `structureConditionCents` write-down; both structures are included | source-verified | Passes. Net holding value = 300000/500000; forced-liquidation haircut applies |
| NAV anchor vs cash realisation | Holding NAV 300000/500000 vs sale net 276000/470000, no net quote published | source-verified + arithmetic | **Gap** (FTW-04) |
| Missing tank after sale | `sell_structure` allows an empty, non-pending tank; the yard path then still orders/delivers to `fuel_tank` | source-verified | **Fails** (FTW-01) |

## End-to-end trace

- **Exposed**: `sell_structure` (`machinery`, `M/A/E`, order 46.6), `get_structure_status` (`operations`, `*`).
- **Reachable**: always listed; `structureInUse` and `lienSaleGuard` are the gates (no lien on opening structures; in-use gates as listed).
- **Executed**: handler checks use/lien, computes gross, caps at basis, settles commission/transport, debits cash, credits `structures` up to the live balance, books the gain/loss, removes the structure and linked seams.
- **Effective**: damaged structures sell for less; `costBasisCents` protects against a build→sell mint; the NAV bucket drops when the asset is removed.
- **Observable**: return data includes `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `bookValueCents`, `gainCents`, `lossCents`, `ignoredArgs`.
- **Settled**: one balanced ledger entry; `finance.cashCents` re-read from the ledger.
- **Repeatable**: selling is once (record removed); a second call returns `UNKNOWN_STRUCTURE`; no build path recreates the utilities.

## Findings

- FTW-01 (Critical), FTW-04 (Medium), FTW-11 (Low).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — sale/NAV are condition-driven and caller-proof; the missing-tank path is a harness hazard and the NAV/realisation gap is undisclosed.
