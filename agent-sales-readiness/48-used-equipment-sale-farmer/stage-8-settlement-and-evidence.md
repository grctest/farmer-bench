# Stage 8 — Settlement and evidence

The fixed-seed probe shows the used-equipment sale genuinely lands in cash, removes the machine, posts a balanced gain/loss and moves NAV — the mechanic is not cosmetic. But there is no committed full-year artifact that exercises a buy → repair → resale strategy: the published 365-day baseline is a crop script that never calls `sell_machine`, and the `cash_out` driver that does call it publishes no band. The persona cannot be shown to run a profitable equipment-trading year.

## What works

- **Seed-1 dispatcher probe (real outcome, `createRun → createSession → invokeTool`):** `get_machinery_status` `OK`; starter `sell_machine` with a bogus `priceCents: 999999999` returned `OK` with engine proceeds 316,958 (caller price ignored); cash 10,000,000 → 10,316,958; NAV machinery 6,378,000 → 5,676,000; NAV total 21,134,000 → 20,748,958. A used `utility_tractor_75` bought for 1,470,000 (condition 58, basis 1,470,000, resale 852,600) sold for 344,755 net with a 1,125,245 disposal loss. The probe succeeded on `/workspace/.tools/bun` (Bun 1.4.4); the anticipated EIO flakiness is recorded as an Info finding. [[lat.md/validity-evidence#Baselines]]
- `settle_machine_auction` settles an alternative sale path with real cash/gain/loss and reserve/no-sold/relist states (`tools/registry/machinery-auction.ts:108-375`), all through `auctionSettlement` (`engine/machinery.ts:1008-1027`). It is gated by the same work-order binding (`:47-49`).
- The engine quote uses the stream-addressed `machinery.auction` RNG (`engine/machinery.ts:961-969`) for the auction path and deterministic arithmetic for the direct path, so seed-1 replays are reproducible. [[lat.md/simulation#Determinism]]
- Four-phase/365-day clock (`engine/clock.ts:20`, `core/calendar.ts:8`) and dual-basis scoring are live, so a 365-day season is a real horizon. [[lat.md/simulation#Phase clock]] [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]

## What is broken or missing for an AI agent

- **F-06 — no full-year equipment-resale evidence and doc drift.** `src/farmbench/runner/scripted.ts` settles only crop sales (`sell_spot` `:604`, `sell_product` `:623`) and never `sell_machine`; `docs/reference/scripted-year-baseline.json` therefore proves nothing about machinery resale (seed 1: profitCents 240,167, `profitable:true`, one harvested lot). `cash_out` is the only driver that calls `sell_machine` (`runner/lifecycle-drivers.ts:985-998`) and has no committed result artifact. [[lat.md/validity-evidence#Baselines]] also contradicts itself, saying the reference is "profitable on one of the three seeds" and "unprofitable on all three seeds", while the committed JSON shows all three profitable.
- **F-02/F-07 — the persona's strategy cannot profit and has no buyer-standing effect.** `sell_machine` makes no `adjustReputation` call (contrast `hire_contractor`/`cancel_contractor_booking` at `tools/registry/machinery.ts:1346,1431`), so buyer standing is untouched by equipment resale; and every sale loses value (Stages 2/7). No `used_equipment_trade_year` driver, band or scenario exists for the sales prompt family ([[lat.md/agent-readiness#Sales and valuation prompts]] says the 58 sales prompts are "not yet run").
- The probe is a small seam-level check, not a 365-day year; the persona could not observe whether repaired resale beats holding across a season.

## How to fix

- Add a `used_equipment_trade_year` lifecycle driver (buy used → repair → sell on a later day) with a published NAV band and a committed seed-1 artifact asserting cash, equipment ledger, NAV machinery and disposal-loss deltas. [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness#Sales and valuation prompts]]
- Reconcile the baseline prose with `docs/reference/scripted-year-baseline.json` and add a `sell_machine` call to a regression driver so the published year actually exercises resale.
- If equipment buyers are meant to have standing, add `adjustReputation(COUNTERPARTY.<buyer>, delta, ...)` to `sell_machine` and `settle_machine_auction` and expose it in observation.

## Evidence

Source-verified: `runner/scripted.ts:604,623`; `runner/lifecycle-drivers.ts:985-998`; `docs/reference/scripted-year-baseline.json` (seeds 1/2/3 profit 240,167 / 1,400,425 / 1,761,889, all `profitable:true`); `tools/registry/machinery.ts:1346,1431`; `engine/clock.ts:20`; `core/calendar.ts:8`. Seed-1 probe outcome above; EIO caveat in folder README. [[lat.md/marketing-channels]] [[lat.md/events-markets#Markets and prices]]
