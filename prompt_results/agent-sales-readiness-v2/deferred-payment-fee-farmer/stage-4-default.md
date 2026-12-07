# Stage 4 - Default

Question: does `BUYER_DEFAULT_HAIRCUT_PCT` apply to the outstanding receivable once, without
also double-charging the storage fee?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Haircut constant | `BUYER_DEFAULT_HAIRCUT_PCT` | 0.5 | `src/farmbench/engine/marketing-contracts.ts:148` |
| Default marker | `buyer_default:<contractId>` | read at collection | `src/farmbench/engine/marketing-contracts.ts:836` |
| Marker writers | none | only read and cleared by appeal | `src/farmbench/engine/marketing-contracts.ts:309`, `:836` |
| Haircut posting | `settleDueForwardContracts` | cash = receivable - haircut; marketing debit for haircut | `src/farmbench/engine/marketing-contracts.ts:839` |
| Recovery rate | `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` | 0 | `src/farmbench/engine/marketing-contracts.ts:163` |
| Appeal | `appeal_contract_default` | clears markers after a granted appeal | `src/farmbench/engine/marketing-contracts.ts:301` |

## What works

- When the marker exists, the haircut is applied once (the contract's receivable is zeroed and
  the status settled), the buyer takes a standing hit and is blacklisted, and a loss notice plus
  write-off notice are filed. The appeal path can clear the markers.
- There is no storage-fee double charge because no storage fee is ever charged.

## What is broken or missing

- **The default path is unreachable from the public surface.** No workflow writes the
  `buyer_default:` marker; it is only read at collection and cleared on appeal. So the haircut
  and the whole buyer-default lifecycle can only fire from pre-seeded state.
- The collection-delay branch is dead by calibration: with a 0% recovery, `recoverableCents` is
  always zero, so no `collection` item is ever scheduled.

## Fixes

- Add a public event/tool that can mark a buyer default (or a seeded NPC default event) and wire
  the collection attempt to it.
- Either calibrate a positive recovery rate or delete the dead collection branch and its notices.
- Regressions: a marked default pays 50% once and blacklists the buyer; an appeal restores the markers;
  a second collection pass pays nothing.
