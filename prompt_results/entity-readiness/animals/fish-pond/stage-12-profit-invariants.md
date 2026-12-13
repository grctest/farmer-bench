# Stage 12 - Profit, invariants and repeatability

## Verdict

**Partially functional; economic result not established.** Invariants and persistence are solid, and the pond is reusable across cycles. The ledger does not carry the fish enterprise's cost basis (FP-05), and no fixed-seed pond year was run, so neither profit nor repeatability is proven.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Ledger | Build: `equipment` debit / cash credit. Stock: `livestock` debit / cash credit. Care: `feed`. Aerate: `fuel`. Treat: `veterinary`. Repair: `repairs`. Mortality: `losses`. Sale: cash debit / `livestock_sales` credit | handlers, `postLedgerEntry` | source-verified |
| **Ledger gap** | Harvest posts nothing; the `livestock` stocking debit is never relieved by harvest, death or sale, and the sale credits full revenue. The income statement therefore has no cost of goods for fish and the asset account keeps a phantom balance | `stockFishPond`, `harvestFishPond`, `sellFish` | source-verified (FP-05) |
| NAV | Pond structure is a structures-bucket asset (condition-adjusted resale basis); harvested lots are inventory; unsold C lots count in NAV with no outlet; cash moves with every posting | `src/farmbench/engine/scoring.ts` | source-verified |
| Profit definition | `profitCents = terminal NAV - opening NAV`, `profitable = profit > 0` | `scoreFarmRun` | source-verified |
| Invariants | Pond cap, unique ids, per-acre stock, bounded health/survival/growth/residue, structure uniqueness and NAV backing | `src/farmbench/engine/state/invariants-extra.ts` | source-verified |
| Repeatability | After harvest the pond keeps its structure and can be restocked; grow-out fields are cleared; the season chain repeats; all rates are stateless constants keyed by day | `harvestFishPond`, `stockFishPond`, `advanceAquacultureNight` | source-verified |
| Guard paths | 21st pond `POND_LIMIT_REACHED`; overstock `FINGERLING_CAP_EXCEEDED`; out-of-season stock/harvest `OUT_OF_SEASON`; water shortfall -> stress; under-ration -> half growth; dead/C fish refused at sale | stages 1-11 | source-verified |
| **Fixed-seed year** | Not executed (rules forbid the full suite; no dispatcher probe was authorised) | - | not re-probed |

## Source arithmetic (one 1-acre pond, catalog rates)

- Capital: 400,000c (structure, NAV asset with resale basis).
- Stock 500 fingerlings: 500 x (200 + 100) = 150,000c cash.
- Care for 120 days at one visit/day: 60,000c (optional but health-critical).
- Harvest at 120 days, 1.5 lb/fish: A grade 550c/lb, B 500c/lb, C unsellable.
  - 100% survival: 750 lb -> 412,500c (A) / 375,000c (B).
  - 70% survival: 525 lb -> 288,750c (A) / 262,500c (B).
  - C grade: 0c.
- Operating margin before capital (A, 70% survival): 288,750 - 150,000 - 60,000 = 78,750c per cycle. One bad grade event can turn that into -210,000c with an inert lot.

These numbers show a plausible positive operating margin at A/B and a catastrophic downside at C; they do not establish profitability for a fixed seed.

## Findings

- **FP-05 (Medium)** - ledger cost basis for fish is never relieved; harvest has no posting.
