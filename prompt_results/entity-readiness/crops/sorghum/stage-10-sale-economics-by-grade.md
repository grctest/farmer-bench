# Stage 10 – Sale economics by quality grade

**Stage question:** Does a clean sorghum lot settle at 450¢/bu from persisted truth across every outlet, with grade/moisture/shrink/freight/liens applied uniformly and no caller-controlled price?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – sell_spot / sell_product / contract tools | source-verified |
| Reachable | Pass – lot + buyer + cash terms | source-verified |
| Executed | Pass – dispatcher routes to settlement | source-verified |
| Effective | Pass – price from lot truth, not caller label | source-verified |
| Observable & recoverable | Pass – quote/ticket previews | source-verified |
| Settled & durable | Pass – ledger posts once | source-verified |
| Repeatable & economical | Pass – bands by reputation | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Catalog spot 450¢/bu | `sorghum.json:64-68` | SV | 450 |
| Live market seeded from catalog | `scenario.ts:638-644,776` | SV | 450 in live runs |
| No-catalog fallback 500¢/bu | `markets.ts:313-317` | SV | **500 (drift)** |
| `marketPrice` reads market state | `markets.ts:575` | SV | live |
| `settledLotPriceCents` from lot truth | `market-sale-paths.ts:474` | SV | live |
| Refusal matrix before ticket | `settledLotPriceCents` → `cropQualityRefusal` | SV | caller label cannot clear |
| Settlement ticket | `elevator.ts:916` (`buildSettlementTicket`) | SV | live |
| `sell_spot` scheduleHaul redirect | logistics registry uses same pricing | SV | consistent |
| Reputation multiplier | `reputation.ts` via `settledLotPriceCents` | SV | live |
| Specialty economics band | `crop-quality.ts:1807,1811` | SV | sorghum spread 0.18/0.12 |

## Trace

`sell_spot`/`sell_product`/contract → `spotQuoteForLot` (`markets.ts:794`) → `marketPrice` (450 live) → `effectiveGradeForLot` → `settledLotPriceCents` → grade/moisture/refusal → `buildSettlementTicket` → `postLedgerEntry` cash/receivable → NAV.

## Source-verified specifics

- Live runs take the 450¢/bu catalog price; the 500 literal is a no-catalog fallback only.
- The prompt's "distinct from corn's 460¢/bu" is not literally true: corn's catalog/market literal is 500 (`markets.ts:233,289`), not 460. This is documentation drift, not a code defect.

## Gaps

- No live sale was executed; settlement is source-read. See finding SOR-02 for the fallback literal.
