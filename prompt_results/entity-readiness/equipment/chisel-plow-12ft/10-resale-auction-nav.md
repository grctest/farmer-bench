# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Condition-priced resale | `resaleValueAtCondition` (`engine/machinery.ts:493`) | `fullConditionValueCents × condition / 100`; opening plow basis 1,000,000¢ → 600,000¢ at condition 60 | source-verified |
| Persisted sale value | `withRecomputedResale`, `realisticResaleValueCents` (`:569`) | appraisal × (1 − hours/5000 − age/20) × 0.75 haircut; opening plow NAV 450,000¢ | source-verified |
| Auction hammer | `auctionRealisedGrossCents` (`:2058`) | condition + hours/age depreciation, 4 %/yr with 0.4 floor, ±10 % seeded noise | source-verified |
| Auction costs | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000`, `AUCTION_RELIST_COST_CENTS = 7_500` (`:1895-1904`) | 3 % commission + 15,000¢ transport; failed sale posts one 7,500¢ relist fee keyed `auction-failed-fee:<listingId>` | source-verified |
| Sell / auction tools | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`tools/registry/machinery*.ts`) | provider-visible; leased machines refuse sale/auction; sale detaches sold attachment ids from surviving machines | source-verified |
| NAV | `scoreFarmRun` (`engine/scoring.ts`) | machinery NAV = sum of persisted `resaleValueCents`; receivables included; forced-liquidation basis at 0.75 | source-verified |
| Lease return | `repossessExpiredLeases` (`machinery-system.ts:1704`) | returns leased machines at expiry and removes the asset; a leased plow cannot be sold/auctioned before that | source-verified |
| Double-post guard | one-time ledger keys; removal from `state.machinery.machines` | second sale call returns `UNKNOWN_MACHINE`; no second cash credit | source-verified |
| Acceptance | `equipment-chisel-plow-12ft.test.ts` | lease repossession/no sale; auction constants | committed-artifact |

## End-to-end trace

1. **Exposed** — `sell_machine` (direct sale) and the three auction tools are
   provider-visible; `get_machinery_status` exposes the asset and lease state.
2. **Reachable** — the opening plow is owned and unleased, so both direct sale
   and auction are reachable. A leased plow (if one were leased) can only be
   returned at expiry.
3. **Executed** — `sell_machine` resolves `machineSaleQuoteCents` from the
   recomputed resale (condition + hours + haircut), blocks leased machines,
   detaches any attachments, posts one cash/equipment gain-or-loss ledger pair,
   and removes the machine. An auction listing records the reserve and quote;
   settle applies the hammer noise, 3 % commission and 15,000¢ transport; a
   failed settle posts the one-time 7,500¢ relist fee and keeps the listing.
4. **Effective** — the plow's opening 450,000¢ NAV is the sale/hammer base;
   condition and hours lower it; the ±10 % noise and costs make the sale
   proceeds differ from NAV but never mint a second posting. A lease return
   drops the asset from `state.machinery.machines`, so NAV and the fleet list
   lose it on the next scoring pass.
5. **Observable** — `get_machinery_status` reports lease expiry and remaining
   days; auction tools return listing/quotes/settlement codes.
6. **Settled** — `scoreFarmRun` sums the persisted `resaleValueCents` (and
   receivables), and the ledger records the sale proceeds once. Invariants
   bound resale to the full-condition basis and reject unknown references.
7. **Repeatable** — a sale is final; a sold plow must be re-bought (subject to
   the duplicate guard clearing) to sell again.

## Notes and gaps

- The 600,000¢ "resale anchor" is the condition-adjusted catalog value, not the
  NAV the plow carries: at the opening state NAV is 450,000¢ because of the
  shared 0.75 used-sale haircut. Both are intentional; the audit records this
  so a benchmark farmer is not surprised by an underwater opening balance.
- A used purchase's basis is the new price (1,400,000¢), so a used plow bought
  at 735,000¢ arrives worth ≈304,500¢ and a later repair/sale is economically
  penalised. This is consistent with `appraisalResaleCents`'s no-flip design,
  not a plow bug.
- Finding **CH12-004** (Low) is the engine-level duplicate guard gap; it does
  not affect the provider-visible sale path.
