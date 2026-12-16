# Stage 3 - Reserve gate

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#auctionMeetsReserve` (1997), `#auctionHammerWithReserve` (2017), `src/farmbench/tools/registry/machinery-auction.ts` settle branch (230-260).

## What works

- `auctionMeetsReserve(grossCents, reserve)` returns `true` when no reserve is set and otherwise `gross >= reserve`; both sides are validated as non-negative safe integers. Reserve is compared against the gross hammer, not net proceeds (`reserveBasis: 'gross'` is reported).
- In `settle_machine_auction` a failed reserve writes `status: 'not_sold'` plus `realisedPriceCents`, returns `sold: false`, posts no ledger entry and keeps the machine in the fleet (`machinery-auction.ts:234-260`).
- A `not_sold` listing cannot be settled again; it returns `NEEDS_RELIST` until `relist_machine_auction` reopens it (`machinery-auction.ts:159-168`).

## What is broken

No functional defect. The only issue is that the reserve is caller-supplied with no engine guidance beyond the observation estimate, which is itself on a different basis (stage 1) - an agent can set a reserve from an estimate that settlement will not reproduce.

## Fix

Once the shared quote from stage 1 exists, publish it as `reserveGuidanceCents` in the listing observation and validate a caller reserve against a documented band rather than accepting any safe integer.
