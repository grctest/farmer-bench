# Stage 3 — Reserve gate

The reserve must genuinely block settlement: a hammer below reserve should leave the machine owned, post no cash and force a relist. This stage works. `auctionMeetsReserve` (`src/farmbench/engine/machinery.ts:982`) is called by the live settle handler, and a failed reserve flips the listing to `not_sold` before any ledger effect is assembled. The seed-1 probe confirmed a 5,000,000 reserve against a 360,944 hammer holds the machine with cash unchanged and returns `NEEDS_RELIST` on a second settle.

## What works

- `auctionMeetsReserve(gross, reserve)` (`machinery.ts:982-996`) returns true when no reserve is set (`:989-991`), otherwise `gross >= reserve` (`:995`), with safe-integer validation (`:986-994`). Its only production caller is `machinery-auction.ts:167` inside `settle_machine_auction`.
- On failure the handler writes `status: 'not_sold'` and `realisedPriceCents`, returns `code:'OK'`, `sold:false`, `reason:'reserve_not_met'` and **returns before** the `applyEffects` block (`machinery-auction.ts:166-189`); no cash, equipment or gain/loss entry is posted and the machine is not filtered out (`:257-260` is on the success branch only).
- A second settle on `not_sold` returns `NEEDS_RELIST` (`:134-143`), so a failed reserve cannot be silently retried into a sale. `settle_machine_auction` also refuses `sold`/`withdrawn` listings with `AUCTION_CLOSED` (`:127-133`). [[lat.md/tool-domains#Result codes]]
- Seed-1 probe: `LIST OK reserve=5,000,000` → `SETTLE_FAIL OK sold:false reason reserve_not_met gross 360944 noise 0.0737`; `cash 9055000` unchanged, `machinePresent true`; `SETTLE_AGAIN NEEDS_RELIST`. The committed test `machinery-configuration-uptime.test.ts:823-853` independently asserts the same hold-and-refuse behaviour.

## What is broken or missing for an AI agent

- **The agent cannot set an informed reserve.** The gate is correct but the reserve input is blind: there is no quote in the observation (Stage 1) and no `get_auction_quote`. A high guess deterministically burns a 7,500 relist fee; a no-reserve listing sells immediately at the hammer. This is an observability defect, not a gate defect.
- **Reserve failure is not published.** `not_sold` is stored on `state.machineAuctions` (`state/types.ts:466-467`) but no `buildObservation` alert or `get_machine_auctions` read exposes it (`observe.ts:895`); the agent only learns by reading the settle result it just called. [[lat.md/tools#Observations]]
- **No automatic relist or expiry.** A `not_sold` listing never closes on a clock event; `relist_machine_auction` is the only transition out (`:300-310`). An agent that does not call it leaves a dead listing forever. [[lat.md/events-markets#Events]]

## How to fix

- Pair the Stage-1 quote tool with a documented reserve band so the agent can choose a reserve below the projected hammer unless it deliberately wants a failure.
- Emit a `reserve_not_met` alert from `buildObservation` with `enablingTool:'relist_machine_auction'` and the `listingId`, and add `get_machine_auctions` so a lost `listingId` is recoverable.
- Optionally add a bounded listing lifetime in `state.machineAuctions` and a night pass that marks stale `open` listings `withdrawn`, so dead listings cannot accumulate.

## Evidence

Source-verified: `machinery.ts:982-996`; `machinery-auction.ts:127-189`; `state/types.ts:466-467`; `tests/unit/engine/machinery-configuration-uptime.test.ts:823-853`. Seed-1 dispatcher probe: failed reserve returned `sold:false / reason reserve_not_met / gross 360944`, cash 9,055,000 unchanged, machine present, second settle `NEEDS_RELIST`. [[lat.md/marketing-channels#Forward contracts and collections]] (reserve/contract analogy) [[lat.md/tool-domains#Result codes]]
