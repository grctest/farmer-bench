# Stage 10 — Resale, auction and NAV (`planter_8row`)

**Stage verdict: Partially functional.** (Disposal paths wired; used-basis economics caveat open.)

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `sell_machine` (45), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (45.5–45.7), `get_machinery_status` (resale, full-condition, book, estimate age, condition-applied quote). | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#get_machinery_status:809–822`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Reachable | Sale refuses leased/liened/in-use machines with specific enabling tools; auction listing/settlement refuses closed/not-sold states; caller price/transport keys echoed in `ignoredArgs`. | `src/farmbench/tools/registry/machinery.ts#sell_machine:1478–1520`; `src/farmbench/tools/registry/machinery-auction.ts:159–165, 410–440` | source-verified |
| Executed | `resaleValueAtCondition` = full-basis × condition/100; `realisticResaleValueCents` adds hours/age depreciation and the 0.75 haircut; `auctionRealisedGrossCents` = book × condition × hoursFactor(1/(1+h/4000)) × ageFactor(1−0.04y, floor 0.4) × seeded ±10% noise; `auctionMeetsReserve` gates gross against reserve; `auctionSettlement` nets 3% commission + 15,000¢ transport. | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_MARKET_NOISE_PCT`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#machineAgeYearsAt`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` | source-verified |
| Effective | Failed reserve marks the listing `not_sold` and posts the flat 7,500¢ fee once (`relistCostCents` stamp); relisting never re-charges; a successful sale removes the machine and closes any listing. | `src/farmbench/tools/registry/machinery-auction.ts:235–284, 390–504`; `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS` | source-verified |
| Observable | Gross, commission, transport, net, book value and full-condition basis returned in receipts; sale quote condition-applied cents published. | `src/farmbench/tools/registry/machinery.ts#sell_machine:1586–1594`; `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Settled | One `cash`/`equipment` posting plus `other_income`/`equipment_disposal_loss` balancing legs; `applyEffects` recomputes cash from the ledger; NAV machinery bucket sums `resaleValueCents`, receivables from `receivables` account. | `src/farmbench/tools/registry/machinery.ts#sell_machine:1531–1583`; `src/farmbench/engine/scoring.ts:780–783, 811`; `#scoreFarmRun` | source-verified |
| Durable | Lease return removes the leased machine (`repossessExpiredLeases` Night pass), and leased kit is barred from sale/auction; once-keys prevent double posting across ticks/year boundary. | `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` (call site line 679); `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| `resaleValueAtCondition` from real condition/hours against 1,000,000¢ anchor | `machinery.ts#resaleValueAtCondition`, `equipment.json` starting fleet | committed-artifact + source-verified | Pass |
| Auction: 3% + 15,000¢ transport, 4%/yr with 0.4 floor, ±10% noise | `machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement` | source-verified | Pass |
| 7,500¢ relist on failed sale, not re-charged | `machinery-auction.ts#auctionToolEntries` | source-verified | Pass |
| `scoreFarmRun` counts implement and receivables in NAV | `scoring.ts:780–783, 811`, `#scoreFarmRun` | source-verified | Pass |
| Lease return removes machine; no double sale posting | Night lease return, once-key guards | source-verified | Pass |
| Used purchase NAV ≈ 391,500¢ vs 945,000¢ paid | `buy_machine:1179–1196`, `realisticResaleValueCents`, `appraisalResaleCents` | source-verified | **Fail — PL8-USED-NAV (Medium)** |

## Stage findings

- **PL8-USED-NAV / USED-BASIS (Medium):** source arithmetic `1,800,000 × 0.58 × (1−0.40−0.10) × 0.75 ≈ 391,500¢` at acquisition against 945,000¢ paid. Ledger posts once; this is a valuation-basis caveat, not a money mint. See `findings-and-fixes.md`.

Runtime behavior not re-probed.
