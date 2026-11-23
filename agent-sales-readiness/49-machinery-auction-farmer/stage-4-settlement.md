# Stage 4 — Settlement

Settlement must convert the hammer into cash, retire the machine from the fleet, and post a balanced ledger entry that NAV can see. This stage works. `auctionSettlement` (`src/farmbench/engine/machinery.ts:1008`) is called by the live settle tool, which debits cash, credits equipment, books gain or disposal loss, removes the machine and marks the listing `sold`. The seed-1 probe confirmed cash +335,116, machine removed, NAV −216,378 and a balanced ledger.

## What works

- `auctionSettlement(gross, transport = AUCTION_TRANSPORT_CENTS 15_000)` (`machinery.ts:1008-1027`) computes `commissionCents = round(gross × AUCTION_COMMISSION_RATE 0.03)` (`:1020`, `:878`) and `netCents = max(0, gross − commission − transport)` (`:1025`). Its two production callers are `machinery-auction.ts:191` and `registry/machinery.ts:504`; both post real effects. [[lat.md/machinery-labor#Acquisition and auctions]]
- The settle handler builds four conditional entries (`machinery-auction.ts:199-236`): cash debit for proceeds, equipment credit for book value, `other_income` credit for gain, `equipment_disposal_loss` debit for loss, then posts them once via `applyEffects` (`:237-246`). It marks the listing `sold` with `realisedPriceCents` (`:247-252`) and filters the machine out of `state.machinery.machines` (`:253-262`).
- Settlement reaches NAV: `collectRawSums` prices machinery from `state.machinery.machines[].resaleValueCents` (`scoring.ts:339-342`) and cash from `state.finance.cashCents` (`:372`), and `assembleNav` sums both into the holding mark (`:400-460`, `computeNav` at `:477`). Removing the machine and adding net proceeds therefore changes the scored NAV, not just a notice. [[lat.md/scoring#NAV and outcomes]]
- Seed-1 probe: `SETTLE_SOLD OK sold:true gross 360944 commission 10828 transport 15000 proceeds 335116 gain 0 loss 609884`; cash 9,047,500 → 9,382,616, `machinePresent false`, NAV 20,737,100 → 20,520,722, `assertLedgerBalanced` YES, listing status `sold`, realised 360,944. The committed test `machinery-configuration-uptime.test.ts:863-882` asserts the exact cash delta and machine removal.

## What is broken or missing for an AI agent

- **Gain/loss uses a different book basis than NAV.** Settlement's `bookValue = min(purchaseCostCents, equipment-ledger balance)` (`machinery-auction.ts:193-198`) while NAV machinery uses `resaleValueCents` (`scoring.ts:339-342`). In the probe the machine's book 945,000 produced a 609,884 disposal loss even though its NAV resale basis was ~551,494. The ledger stays balanced, but the reported `lossCents` is not the NAV delta; an agent reading `lossCents` cannot reconcile its score change.
- **No deferred receivable path.** Auction proceeds hit cash immediately (`:200-208`); there is no receivable, buyer-standing or default/haircut mechanic like the forward-contract channels in [[lat.md/marketing-channels#Forward contracts and collections]]. For this narrow lens that is acceptable, but "buyer standing" is simply absent — an auction cannot build or damage reputation.
- **Transport is a flat 15,000 cents regardless of distance** (`machinery.ts:880`, `:1010`), so a cheap machine can be driven to `netCents = 0` by fixed fees. This is uncalibrated rather than broken; it was visible in the probe (15,000 of a 360,944 gross).

## How to fix

- Report an explicit `navDeltaCents` in the settle result computed from the machine's `resaleValueCents` and the cash credit, and reconcile `gainCents`/`lossCents` against the same basis so agents can audit score movement.
- If the design wants buyer standing for auctions, add a `buyerId`/standing seam and route a `buyerStandingDelta` through the same ledger effect; otherwise document that auctions are cash-only and do not touch receivables/reputation.
- Move `transportCents` to a catalog-backed distance/haul quote (reuse `elevator`/`logistics` rate helpers) instead of the flat `AUCTION_TRANSPORT_CENTS`, and add a fixed-seed assertion that net proceeds stay positive for the starter machines. [[lat.md/catalog-domains#Operations catalogs]]

## Evidence

Source-verified: `machinery.ts:878,880,1008-1027`; `machinery-auction.ts:191-262`; `scoring.ts:339-342,372,400-460,477`; `tests/unit/engine/machinery-configuration-uptime.test.ts:863-882`, `tests/unit/engine/machinery-09-gaps.test.ts:552-560`. Seed-1 probe: cash +335,116, machine removed, NAV 20,737,100 → 20,520,722, ledger balanced, loss 609,884. [[lat.md/scoring#NAV and outcomes]] [[lat.md/machinery-labor#Acquisition and auctions]]
