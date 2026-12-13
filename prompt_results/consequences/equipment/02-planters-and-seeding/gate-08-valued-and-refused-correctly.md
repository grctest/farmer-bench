# Gate 8 — Valued and refused correctly

**Gate verdict: PASS for planter condition/age/hours valuation and lien refusal;
PARTIAL for seed contamination (no truth exists to consume).**

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| `sell_machine` | `realisticResaleValueCents`: condition once, hours/age depreciation, 25% used haircut, then 3% commission + transport | leased refused; lien requires release; in-use refused | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Auction | book × condition × hours × age × seeded noise; reserve on gross | reserve fail `not_sold`; relist fee | [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |
| NAV | `resaleValueCents` per machine with 0.75 book haircut | leased = 0 | [[src/farmbench/engine/scoring.ts#computeNav]] |
| Crop lot | stand-derived biological yield × cumulative quality, graded at harvest | grade discounts at every sale path | [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] |
| Seed lot exit | `seedLotExitGate` exists (`SEED_CLEAN`/`SEED_MAX_DOCKAGE`/`SEED_DISPOSAL`) | **no caller at any outlet** | [[src/farmbench/engine/crop-completion.ts#seedLotExitGate]] |

The planter sale consumes the same condition truth as NAV and repair. No caller
label can raise it: `sell_machine` echoes caller price keys in `ignoredArgs`.

## Gap

- **P2-01:** because no producer stamps `SeedLotState.contamination`, the exit
  gate cannot refuse or max-dock a tainted lot at sale, donation, feed
  diversion, insurance, salvage or collateral. A clean and a (hypothetical)
  tainted lot are indistinguishable to every outlet.

## Evidence

Source-verified. Buyer behavior at seeds 1/2/3: **not re-probed**.
