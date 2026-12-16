# Stage 6 — Channel separation

**Verdict: fully functional.** Florist/cull channels accept only bunch flower lots; elevator/specialty/oil-crush paths accept only the oilseed, with standing and identity gates and no caller price.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_direct`, `sell_product`, `sell_spot`, `sign_specialty_contract` | source-verified |
| Reachable | pass | lot, standing, capacity, contract terms | source-verified |
| Executed | pass | `marketChannelsToolEntries` (`market-channels.ts`), `marketsToolEntries` (`markets.ts`), `specialtyMarketToolEntries` (`markets-specialty.ts`) | source-verified |
| Effective | pass | `florist_direct`/`flower_cull` refuse non-flower lots by unit/grade; `oil_crush` is limited to `sunflower` in pounds; `settledLotPriceCents` ignores caller price; IP settlement uses `identityPreservedSettlementCents` and `cleanoutComplete` | source-verified |
| Observable | pass | channel lists, standing block, ignored-arg echoes | source-verified |
| Settled/durable | pass | cash/receivable once, inventory consumed once | source-verified |

## Trace

- Engine: `sellSpotLot` (`markets.ts`), `settledLotPriceCents` (`market-sale-paths.ts`), `identityPreservedSettlementCents`/`cleanoutComplete` (`specialty-contracts.ts`), `buyerStandingBlock` (`buyer-standing.ts`), `isFloristProgramme` (567), `flowerLotMassPathRefusal` (`flower-enterprise.ts`).
- Channels: `florist_direct`, `flower_cull`, `oil_crush` (`markets.json`).
- Persisted state: standing, inventory, contracts, scheduled collections.
- Ledger/NAV: cash/receivable, inventory.

## Notes

MX-06 is resolved: the cull bunch channel and the oil-crush pound channel are distinct, and a bunch cannot enter oil crush by alias. Identity-preserved sunflower settlement enforces cleanout and IP identity.

## Fix gap

No channel-level finding; the only remaining separation gap is the missing flower NAV line (MX-1).
