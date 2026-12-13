# Findings and fixes - 49 machinery-auction farmer

| id | Severity | Title |
|---|---|---|
| FB-49-01 | Medium | Pre-listing hammer estimate uses a different seed and book basis than settlement |
| FB-49-02 | Low | Auction hammer omits the used-sale haircut applied by the direct sale |
| FB-49-03 | Low | No bidding action is exposed; the hammer is engine-drawn |

---

## FB-49-01 - Medium - Pre-listing hammer estimate uses a different seed and book basis than settlement

- **Evidence class:** source-verified.
- **Where:** observation `src/farmbench/engine/observe-views.ts:1057-1090` (`bookCents = machineBookValueCents(machine)`, `seed = energyWeatherSeedForState(state)`); settlement `src/farmbench/tools/registry/machinery-auction.ts:196-215` (`bookCents = fullConditionValueCents(machine)`, `seed = context.seed`); seed derivation `src/farmbench/engine/diversified-enterprises.ts:133-140`.
- **Why:** `auctionRealisedGrossCents` is deterministic in `(seed, day, machineId)`, so two different seeds produce two different noise draws. The book basis also differs for in-run purchases (`machineBookValueCents` caps by purchase cost/ledger, `fullConditionValueCents` does not). An agent planning a reserve from `grossEstimateCents` cannot reproduce that number at settlement, which undermines reserve choice. `lat.md/machinery-labor.md` already notes the book-basis part of this split.
- **Exact fix:** compute the observation estimate with `fullConditionValueCents(machine)` and the same run seed used by the tools (`context.seed`; if observation has no context, publish the estimate as explicitly indicative and label it so). Prefer one shared `auctionHammerFor(state, machine, listing, seed)` helper called by both.
- **Positive regression scenario:** for a given seed/day/machine, `auctions.machines[i].grossEstimateCents` equals the hammer returned by `settle_machine_auction`.
- **Negative regression scenario:** a machine with no listing is unaffected.

---

## FB-49-02 - Low - Auction hammer omits the used-sale haircut applied by the direct sale

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (2035-2100) versus `#realisticResaleValueCents`/`#machineSaleQuoteCents` (618-640, 1983-1990) with `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (1968-1975), consumed by `sell_machine` (`src/farmbench/tools/registry/machinery.ts:1512-1517`).
- **Why:** the direct-sale outlet pays 75% of the hours/age-adjusted value; the auction pays 100% ± 10% noise before 3% commission + transport. The auction dominates the direct sale in expectation for every machine, and no doc states this channel spread as intended.
- **Exact fix:** either document the spread explicitly as channel differentiation (direct sale = liquidity discount; auction = sale effort/reserve risk), or apply the same haircut inside `auctionRealisedGrossCents` and keep one used-market authority.
- **Positive regression scenario:** whichever choice, a doc and a test pin the expected gross relationship between the two outlets.
- **Negative regression scenario:** settlement math and reserve basis are unchanged.

---

## FB-49-03 - Low - No bidding action is exposed; the hammer is engine-drawn

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` (28-534) exposes only list / settle / relist; the hammer is drawn inside `settle_machine_auction` from `auctionRealisedGrossCents`.
- **Why:** an agent cannot bid, observe competing bids, or influence the hammer beyond the reserve. If the intended "machinery auction" tech tree includes bidding, it is missing; the current design is a sealed one-shot draw. The prompt's stage 6 explicitly asks whether listing, bidding and settle are all reachable.
- **Exact fix:** either add a documented `bid_machine_auction` action (with engine-owned bid limits and no caller price authority) or state in the tool description and `lat.md` that bidding is intentionally simulated by the seeded hammer and only listing/reserve/settlement are agent actions.
- **Positive regression scenario:** an agent can either bid (new) or read a doc that removes the dead-end (documented).
- **Negative regression scenario:** existing list/settle/relist behavior is unchanged.
