# Gate 9 — Settled and durable

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Head/value removal | single path | `removeHeadAndValue` (`lat.md/livestock.md:19`) | committed-artifact |
| Slot revenue | keyed once per processor/day | `processorSlotLedgerKey` (`livestock-processing.ts:180`) | source-verified |
| Cash/commission/yardage | auction schedule | `auctionSale` (`livestock-processing.ts:677`), `cullSettlementCents` (`:589`) | source-verified |
| Disposal single-writer | keyed per death movement | `advanceDisposalCompounding` (`livestock-husbandry.ts:1675`), `MAX_DISPOSAL_SETTLEMENT_KEYS` (`:1665`) | source-verified |
| Ledger | double-entry | `postLedgerEntry` (`livestock-tick.ts:687`) | source-verified |
| NAV | livestock par/0.85 | `computeNav` (`scoring.ts:777`), `scoring.ts:798` | source-verified |
| Score | dual-basis | `scoreFarmRun` (`scoring.ts:1028`) | source-verified |

## Verdict

Functional. Head removal, slot booking and disposal are once-keyed; NAV includes livestock as a scored asset.
