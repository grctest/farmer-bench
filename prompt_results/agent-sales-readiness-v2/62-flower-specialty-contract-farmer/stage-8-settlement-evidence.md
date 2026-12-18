# Stage 8 - Settlement and evidence

**Prompt question (section 3.8).** Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Verdict: works at the settlement call; missing as season evidence.** The cash and the inventory debit are real and repeatable across seeds. No receivable is created, buyer standing never moves, and there is no 365-day evidence for the florist programme - the committed counterfactual for this prompt is an explicitly labelled corn market-price proxy.

**Probe commands** (fixed seeds `1` and `2`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts A_honest
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts A_honest_seed2
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts B_no_contract
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts B_no_contract_seed2
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts F_missed_slot
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts F_control
```

**Observed ledger deltas:**

| Case | Seed | Cash delta | Inventory effect | Receivable | Standing |
|---|---|---|---|---|---|
| `A_honest` | 1 | **+40,080c** | -60 bunches (100 -> 40) | none | unchanged |
| `A_honest_seed2` | 2 | **+40,080c** | -60 bunches (same take) | none | unchanged |
| `B_no_contract` | 1 | **+66,800c** | -100 bunches | none | unchanged |
| `B_no_contract_seed2` | 2 | **+66,800c** | -100 bunches | none | unchanged |
| `F_missed_slot` | 1 | **-86,593c** (= `F_control`) | none | none | unchanged (`{}`) |

The direction is stable across seeds: the premium pays in both, and the missed slot changes nothing in both. Re-running the entire case set with `PROBE_SEED=2` reproduced every line above byte-for-byte (including the -86,593c Night) - the day-1 flower quote is the catalog 650c in both seeds, so the exact quote did not differ even though the seed did.

```
A_honest {"settle":"OK","payableCents":40080,"priceCentsPerUnit":650,"ipPremiumCentsPerBu":18,"shortfallPenaltyCents":0,"cashDeltaCents":40080,"lotQuantityLeft":40,"settledLotIds":["LOT-A"],"settlementDay":1,"bookedDeliveryDay":200}
A_honest_seed2 {"settle":"OK","payableCents":40080,"priceCentsPerUnit":650,"cashDeltaCents":40080}
B_no_contract {"sample":"OK","identityGates":{"approvedSku":true,"isolation":true,"cleanout":true,"cleanoutEvidence":"no_evidence","offType":true,"refuge":true,"audit":true,"allMet":true},"settle":"OK","payableCents":66800,"ipPremiumCentsPerBu":18,"contractsSigned":0,"documentsFiled":0,"cashDeltaCents":66800}
B_no_contract_seed2 {"settle":"OK","payableCents":66800,"cashDeltaCents":66800}
F_missed_slot {"cashDeltaCents":-86593,"counterpartyStanding":{},"contractStatus":"signed","specialtyScheduledItems":1,"deliveryMissNotices":0}
F_control {"cashDeltaCents":-86593}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| Cash posting | `markets-specialty.ts:1741-1809` (`postSpecialtySettlement`) | Called by the settle handler at `:1598` (and `:1183`, `:1549`). Posts `cash` debit / `crop_sales` credit through `postLedgerEntry` and recomputes `finance.cashCents`. |
| Inventory debit | `markets-specialty.ts:1601-1606`, `:1552-1556`, `:1186-1190` | `consumeInventoryQuantity` (`storage-logistics.ts:873`) reduces the lot quantity and book value. |
| Receivables | - | No `accounts_receivable` posting exists on this path; `grep receivable` in `markets-specialty.ts` returns nothing. |
| Buyer standing | - | `markets-specialty.ts` imports no buyer-standing module; `getBuyerStanding`/`recordBuyerSale` are not called. Forward-rail misses move standing in `market-system.ts:1055`; the specialty scheduled item never reaches that path. |
| Night settlement of contract state | - | No Night system reads `signedSpecialtyContracts`; the read-only `namedDeadlines` (`observe-alerts.ts:655`) is the only consumer outside the tools. `advanceFlowerEnterpriseNight` (`flower-enterprise.ts:980`) emits notices for florist-demand settlements, not for the specialty programme. |
| Committed counterfactual for this prompt | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1547-1610` (`FLOWER_SALES_LENSES`), `:718-744` (`marketLens`) | Lens `62-flower-specialty-contract-farmer` stages a corn lot `CF-LOT` (productId `corn`, unit `bu`) and varies the corn market price 580 vs 300, then runs the sale steps. |
| Committed artifact entry | `docs/reference/scripted-year-baseline.json` (lens `62-flower-specialty-contract-farmer`) | `{"lens":"62-flower-specialty-contract-farmer","seed":"3","metric":"cash","deltaCents":11948,"pass":true,"proxy":true}`. |

## What works

- The settlement is not cosmetic: cash rises by exactly the posted payable and the lot quantity falls by the settled quantity in the same call (`A_honest`: +40,080c, 100 -> 40).
- It is deterministic and seed-stable for the direction of the result: seed 1 and seed 2 both pay 40,080c for 60 bunches and 66,800c for 100 bunches, because the day-1 flower quote is the catalog 650c in both.
- A caller price does not change any of it (`P_caller_marks`, stage 7).

## What is broken or missing

- **No receivable.** The path is cash-only; the prompt's "receivables" channel is never exercised. There is no deferred-payment option for a specialty contract.
- **No buyer standing.** Neither a delivery nor a missed delivery moves any standing record (`F_missed_slot` prints `{}`). The only standing authority on the florist side is the direct channel's `deliveryWindowStandingDelta`/`directStandingDelta` (`direct-channels.ts:162-200`), which this path does not call. See FB-17.
- **No shortfall on the miss**, so the "contract" side of the season loop is zero: the premium pays on whatever is delivered and nothing is booked for what is not (stage 5).
- **The 365-day evidence is a proxy.** The committed lens for `62-flower-specialty-contract-farmer` is a corn `marketLens` with `proxy: true` and a +11,948c cash delta on seed 3 - it prices a corn lot at 580 vs 300c/bu, not the florist programme, identity, slot or shortfall. It cannot validate this lens. See FB-16.
- **No flower-growing scripted driver was found** that could produce a full-season, programme-settled run (grep of `runner/scripted.ts` and the lifecycle drivers shows only the proxy flower lenses and the flowering-heat rule). No full 365-day probe was run in this audit (operator compute constraint), so the season-level claim remains unproven rather than disproven.

## How to fix

1. Add a real florist lens (or scripted driver steps) that plants cut flowers, signs `florist_recurring`, books a slot, holds the bunches in a cooler, delivers in the window, and reports cash + NAV + standing - replacing the corn proxy for lens 62.
2. Add a Night pass that expires overdue specialty contracts and books the shortfall (cash, then `accounts_payable`), and moves buyer standing on delivery and miss.
3. If deferred payment is intended for specialty contracts, post an `accounts_receivable` row instead of immediate cash.
4. Re-run the 365-day probe when compute is available and attach the terminal NAV and contract ledger to this folder.
