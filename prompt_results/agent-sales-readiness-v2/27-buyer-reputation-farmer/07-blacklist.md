# Stage 7 — Blacklist

Question: check `buyerStandingBlock`; is a blacklisted buyer actually removed from the dispatcher
sale tool?

## What works

- **source-verified** `buyerStandingBlock` returns `BUYER_SUSPENDED` with an enabling tool when the
  buyer is blacklisted (`src/farmbench/engine/buyer-standing.ts:222-235`).
- **source-verified** It is enforced before settlement:
  - spot sale destination (`markets-tool-sell-spot.ts:326`),
  - elevator settlement (`market-system.ts:1579`),
  - forward contract signing (`marketing-contracts.ts:486-488`).
- **source-verified** `blacklisted` is true for either a persisted list entry or the score band
  (< 15), with `blacklistCause` distinguishing `'list'` from `'band'` (`buyer-standing.ts:186-210`).
- **source-verified** `appeal_contract_default` removes a listed buyer after evidence passes, charges
  25,000 cents, restores standing and clears `buyer_default` markers (`market-channels.ts:269-430`).

## What is broken

- **source-verified** A band-blacklisted buyer (`cause: 'band'`, score < 15) has **no appeal path**:
  the appeal tool refuses anyone not in `blacklistedBuyers` (`market-channels.ts:287-295`), and
  `buyerStandingBlock` routes that case to `get_market_standing`. With repeated hits (e.g. seller
  shortfalls, see stage 5) a buyer can drop from 50 to < 15 with no recovery.
- **source-verified** The appeal always succeeds once evidence is accepted: the seeded `draw` is
  computed but `granted` is hard-coded `true` (`market-channels.ts:334-337`), so `reviewDraw` is
  decorative.

Fix: allow an appeal for band-caused blacklists (or a slow score recovery on good sales), and make
`granted` a bounded function of the seeded draw if a chance is intended.
