# Stage 12 - Death, disposal and disease failure

## Verdict

**Partially functional.** Death causes, removal from effective hives, disposal and contract reconciliation are real. Two Low defects: population asymptotes at 1 so the `population <= 0` death paths are unreachable, and winter kill removes colonies without a write-off ledger entry.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Death causes | Varroa damage (health debit above the 0.5 gate), queenlessness (7.5%/week), winter loss (base 30%, 25-35% band), starvation (winter ration and dearth debits), spray drift (5 health on the 0.1 roll) | `createApiarySystem`, `updateColony`, `winterLossFraction` | source-verified |
| Removal from service | `effectiveHives` counts only population > 0 and weights by health; rented-hive credit likewise; a dead colony contributes no pollination even while the record remains | `effectiveHives`, `rentedHivesForField` | source-verified |
| Winter loss | Day 365 night rolls each colony once per year, removes losers, stamps survivors, and reconciles accepted contracts: releases seams, refunds the once-keyed deposit and posts `APIARY_CONTRACT_CANCELLED` beside `APIARY_WINTER_LOSS` | `createApiarySystem`, `reconcileApiaryContractsAfterColonyLoss` | source-verified |
| Disposal/replacement | Dispose writes off `valueCents` to `losses` and removes colony+seam; replacement re-establishment costs 25,000c | `disposeColony`, `manageBeesCore` | source-verified |
| Contract rollback | Dispose/sell refuse a colony reserved by an accepted contract with `CONTRACT_REVIEW_REQUIRED`; the winter-loss path cancels and refunds instead of leaving a dangling contract; settlement is once-keyed | `disposeColony`, `sellHiveColony`, `reconcileApiaryContractsAfterColonyLoss` | source-verified |
| Invariants | Accepted contracts must name colonies present in the apiary; settled contracts are history; no settlement fields on accepted contracts; settlement cents recompute from kind and fee factor | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| **Population floor** | `updateColony` rounds `population * (1 - mortality)`; at population 1 the result rounds back to 1 for every catalog rate, so natural mortality/starvation never reach 0. `population <= 0` branches (dead alert, `NO_LIVE_COLONY`, harvest skip) are unreachable without external state. | `src/farmbench/engine/bees.ts#updateColony` | source-verified (HB-15) |
| **No winter write-off** | Winter loss filters the apiary array and posts no ledger entry, while disposal credits the `apiary` asset account; the ledger keeps the lost hives' value. NAV reads colony state, so scoring is right but the asset account diverges. | `createApiarySystem`, `disposeColony` | source-verified (HB-16) |

## Trace

A colony loses productivity first and existence last: mites and queenlessness cut health and population, winter loss removes the record, disposal removes it on demand. The apiary system's reconciliation is the strongest part of this stage - a contract can never be left naming a colony the apiary no longer holds, and the deposit refund is once-keyed so a replay cannot pay twice. The two defects are bookkeeping: a rounding floor that makes "population 0" a theoretical state, and a missing loss posting on winter kill.

## Findings

- **HB-15 (Low)** - population asymptotes at 1; `population <= 0` death branches are unreachable through normal tick rates.
- **HB-16 (Low)** - winter-killed colonies leave the `apiary` ledger asset uncredited (no loss entry), unlike disposal.
