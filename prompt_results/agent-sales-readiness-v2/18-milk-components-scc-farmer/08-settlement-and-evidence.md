# Stage 8 - Settlement and evidence

**Persona objective:** after 365 days, the milk story must be visible in cash, receivables, NAV or buyer standing - not just in notices. And the same fixed-seed year must be replayable by the next auditor.

**Docs read:** `lat.md/finance.md` (Ledger, Night settlement), `lat.md/scoring.md` (NAV and outcomes, Evidence and counterfactual lanes), `lat.md/runner-scripts.md` (Scripted farm driver, Lifecycle drivers), `lat.md/validity-evidence.md` (Baselines), `lat.md/enterprise-economics.md` (Chains and sale paths).

## Where milk value can land

| Destination | Code path | Real? |
| --- | --- | --- |
| Cash | `sellLivestockProduct` -> `livestockSaleBookValueEntries({proceedsAccountId: 'cash'})` -> `postLedgerEntry`; `markets.ts` also posts sale friction | Yes |
| Receivables | Same helper with `proceedsAccountId: 'receivables'` when a processor pickup is scheduled; `market-system.ts#settleProcessingItems` later debits cash / credits receivables | Yes |
| Herd / inventory book | collect debits `inventory` / credits `livestock_sales` at catalog base; sale credits inventory and books margin to `livestock_sales` or `losses` (`livestock-value.ts#livestockSaleBookValueEntries`) | Yes |
| NAV | inventory value via `computeNav`; herd bucket via `zone-observability.ts#livestockNavValueCents`; environmental bucket prices honey/standing etc. | Yes (with the book-vs-settleable gap in F-10) |
| Buyer standing | `recordSaleReputation(state, 'processor', revenueCents)` in the sale | Written, but not read by the milk price (F-18) |
| Dump loss | Night `dumpedMilkLossCents` -> `losses`/`livestock_sales` | Yes at full dump |

A milk sale is therefore not cosmetic: it posts an integer-cent balanced entry and either cash or a receivable that settles later. The component/SCC multiplier is folded into that posting.

## What the season-scale evidence shows

- **No dairy season evidence exists.** The scripted reference year is "a deterministic crop-and-layer script" (`lat.md/runner-scripts.md`, Scripted farm driver) and its committed result is unprofitable on all three seeds (profit -23,045,970 / -27,508,202 / -16,597,981 cents, `lat.md/validity-evidence.md`, Baselines). It does not include a dairy herd, a milking, a tank or a milk sale.
- **The "dairy" lifecycle driver does not farm dairy.** `lifecycle-drivers.ts#runLifecycleDriver` matches `dairy_day_loop` to `runPhaseLoop(..., [{name: 'manage_livestock', args: {action: 'inspect'}}], ...)` - a read-only inspection loop. Its band (0.5-2x opening NAV) is a provisional guardrail, not a measured dairy outcome. See F-17.
- **The opening farm has no dairy herd.** `scenario.ts` `LIVESTOCK` is one 60-head layer flock; a dairy enterprise must be bought (6-40 head, 200,000 cents/head) plus a parlor (9,000,000 cents new / 200,000/month lease) and bulk tank (2,200,000 new / 50,000/month lease). It is reachable with used or leased equipment but never exercised by a committed artifact.

I did not execute a full 365-day run: the docs themselves say a full-year realism replay is impractical for the golden suite (`lat.md/testing.md`), and the operator forbids compute-heavy test runs. The fixed-seed probes recorded here are the runtime evidence I did execute (P1-P3).

## What works

- Money movement is double-entry and reconciled (`postLedgerEntry` rejects unbalanced entries; `finance.cashCents` is recomputed from the ledger).
- Processor pickup is a real receivable with a Night settlement, not a promise.
- The sale result discloses the components, SCC discount, net multiplier, dump share, spoilage share and grade, so a milk check can be reconciled after the fact.

## What is broken

1. **No end-to-end dairy evidence at season scale.** No driver, scenario or reference artifact milks, cools, treats and sells over 365 days. The milk chain is only covered by unit-level helpers and short reads. See F-17.
2. **The book value of milk is not its settleable value.** Collect books base value regardless of the persisted multiplier; NAV carries that until the sale posts the offsetting loss. See F-10.
3. **The cold-chain loss is not in the cash story.** Spoilage is unreachable at sale (F-02) and stored milk never ages (F-10), so a year of warm storage produces no loss.
4. **The season's milk check is 2.27x the calibrated price basis** (F-01), so any 365-day dairy profit number would not be comparable to the published Class III economics.

## Fixes

- Add a `dairy_year_loop` lifecycle driver that buys a lactating herd + parlor + tank, milks twice a day, services the cooler, treats mastitis, sells milk weekly, and records the milk check; commit a fixed-seed reference artifact with a NAV band.
- Extend the scripted reference year to include one dairy herd and one milk sale so the economic anchor covers the dairy sales tree.
- Close F-01, F-02, F-03 and F-10 before treating any dairy-year result as comparable.
