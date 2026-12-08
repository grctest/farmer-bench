# Verification - machinery auction

## Fixed setup
- Seed: 42 (prompt suggests `--seed 1`; the RNG is seed-string keyed and behaves identically).
- Ruleset: current (`realism_v1` per land docs).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.

## What I verified (source-verified)
- `auctionRealisedGrossCents` inputs: condition, hours, age, seeded noise (`machinery.ts:1822-1878`).
- Reserve gate live path: `auctionMeetsReserve` → `auctionHammerWithReserve` → settle (`machinery.ts:1881-1918`, `machinery-auction.ts:215-257`).
- Settlement posts cash and removes the machine (`machinery-auction.ts:260-331`).
- Relist fee charged once (`machinery-auction.ts:445-475`).
- Three auction tools registered in phase M/A/E (`machinery-auction.ts:25-499`, `tools/registry/machinery.ts:1579`).
- Caller price keys ignored and echoed (`quote.ts:16-27,61-63`).
- Observation auctions slice and enabling tool (`observe-views.ts:978-1037`).

## What I could not verify
- Whether `availableToolsForState` exposes each auction tool in every relevant state (only phase/registration traced).
- Any 365-day economic outcome: **not re-probed** (no harness run, per brief).
- Actual cash landing over a season: source path only.

## Queries used
- `grep` for `auctionRealisedGrossCents|auctionMeetsReserve|auctionSettlement|AUCTION_RELIST_COST_CENTS` across `src/farmbench`.
- `grep` for `machineAuctions|landAuctions` in `observe.ts`/`observe-views.ts`.
- Direct reads of `machinery-auction.ts`, `machinery.ts:440-699,1680-2019,2480-2519`, `quote.ts`, `observe-views.ts:960-1037`.

## Evidence-class summary
- source-verified: all findings MA-1..MA-6.
- committed-artifact: lat docs `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md` (used to confirm intent).
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass
Re-verified every MA finding against current source (no harness, model provider or lat CLI run; no dispatcher probe authorized).
- Re-verified: `auctionRealisedGrossCents` and its inputs (`machinery.ts:1822-1878`); `realisticResaleValueCents`/`appraisalResaleCents` (`machinery.ts:565-580`, `transaction-friction.ts:127-142`); NAV machinery bucket (`scoring.ts:574-577`); reserve gate and settlement (`machinery.ts:1881-1895,1973-1992`; `machinery-auction.ts:199,215,232,260`); relist fee (`machinery-auction.ts:445-475`); `sell_machine` (`tools/registry/machinery.ts:1451-1575`); observation slice (`observe-views.ts:978-1014`); `get_auction_quote` (`quotes.ts:511-568`); auction bounds/invariant (`foundation-seams.ts:21,531`, `invariants-foundation.ts:637-673`).
- Could not verify: any 365-day economic outcome; dispatch availability per state. Runtime **not re-probed**.
- Grep/read queries used: `auctionRealisedGrossCents|auctionMeetsReserve|auctionSettlement|AUCTION_RELIST_COST_CENTS|realisticResaleValueCents`; `machineBookValueCents|fullConditionValueCents|appraisalResaleCents`; `not_sold|NEEDS_RELIST|relisted`; `machineAuctions`; `withdrawn|withdraw`; `IGNORED_PRICE_KEYS|ignoredArgs`; `maxMachineAuctions`; reads of `machinery.ts:440-699,1680-2019`, `machinery-auction.ts` (full), `observe-views.ts:970-1049`, `quotes.ts:480-599`, `structures.ts:110-329`, `foundation-seams.ts`, `invariants-foundation.ts:620-679`, `scoring.ts:540-599`.
- Evidence-class summary: source-verified - MA-1, MA-2, MA-3, MA-4, MA-5, MA-6, NEW-01, NEW-02, NEW-03; committed-artifact - lat `machinery-labor.md` auction paragraph; runtime-probed - none.
- Dispositions: 5 confirmed / 1 corrected (MA-2) / 0 invalidated / 3 new.
