# Stage 7 — Sale settlement

Both live machine-sale tools reject caller-supplied prices and settle engine-derived quotes into cash, gain/loss accounts and NAV via the ledger. That is the healthy part. The two tools disagree on the formula, only the auction tool uses the age/hours helpers, neither records buyer standing, and the documented acquisition helpers are dead code that would accept a caller price if ever wired.

## What works

- `sell_machine` (`src/farmbench/tools/registry/machinery.ts:477-577`) reads only `machineId` (`:484-488`); there is no `priceCents` argument in the handler or the fallback schema (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.sell_machine`). It also refuses machines bound to work orders (`:492-498`), computes an engine quote (`:499-504`), posts cash, equipment removal, gain and loss (`:512-559`) and removes the machine (`:560-568`). [[lat.md/tool-catalog#Machinery and labor]]
- `settle_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:111-279`) reads `listingId` and at most a reserve (`:117-143`); the reserve is a *filter* passed to `auctionMeetsReserve` (`:166-167`), never a price source. The hammer price is engine-derived (`:157-165`), settled net of commission/transport (`:191-192`), posted (`:199-246`), recorded (`:247-252`) and removes the machine (`:254-262`). [[lat.md/machinery-labor#Acquisition and auctions]]
- Both tool groups are live in the canonical registry (`registry/machinery.ts:581-582`; `src/farmbench/tools/registry.ts:162`), and the fallback schemas expose `machineId`, `listingId`, `reservePriceCents`, `conditionGain`, `vendor` and `express`, so a native tool caller can drive the whole loop. [[lat.md/tool-domains#Schema fallbacks]]
- Receivables are not involved: these are immediate cash sales; `collectRawSums` reads `finance.cashCents` directly (`src/farmbench/engine/scoring.ts:372`) and machinery drops out of the bucket (`:339-342`). [[lat.md/scoring#NAV and outcomes]]

## What is broken or missing for an AI agent

- **Two contradictory quotes.** `sell_machine` uses `resaleValueCents × condition/100 × 0.75` (`registry/machinery.ts:499-501`) while the auction uses `book × condition × hours × age × noise` (`machinery.ts:926-979`). The agent cannot predict which value a machine will realise without reading source; no tool previews either quote.
- **Double condition scaling** in `sell_machine` (resale already condition-scaled, `machinery.ts:243-255`) and in the auction's `bookCents = purchaseCostCents ?? resaleValueCents` fallback for opening-fleet machines (`machinery-auction.ts:156`; `scenario.ts:355-378`). The auction quote for a starting machine is therefore `FCV × condition² × hours × age`, not the documented `book × condition × hours × age`.
- **Buyer standing / collateral channels do not see machine sales.** `adjustReputation` is imported in `registry/machinery.ts` only for contractor actions (`:1346,1431`), and `lienSaleGuard` (`src/farmbench/engine/lender.ts:483-492`, itself a no-op while nothing pledges collateral, per its own comment) is called only by grain tools (`src/farmbench/tools/registry/markets.ts:173,1106`; `market-channels.ts:220`). [[lat.md/marketing-channels#Forward contracts and collections]]
- **Dead acquisition helpers with a caller-price seam.** `buyMachine`, `sellMachine`, `leaseMachineCostCents` and `contractorHireCents` (`src/farmbench/engine/equipment-acquisition.ts:7-59`) have no production caller; the only imports are tests (`tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts:10-12,46-50`; `tests/unit/engine/equipment-market-storage-calibration.test.ts:10,28`). `sellMachine(state, machineId, proceedsCents)` takes a caller price and mutates `finance.cashCents` directly (`:26-42`) — a mint if ever exposed. The file's header claims tools consume these helpers (`:1`), which the grep disproves.

## How to fix

- Collapse both sale paths onto one pricer that takes `(machine, seed, day, machineId)` and returns gross/commission/transport/net with a `dry_run` preview tool; delete the `0.75 × condition²` branch.
- Pass `fullConditionValueCents(machine)` as `bookCents` in `settle_machine_auction` (`machinery-auction.ts:156`) and give opening-fleet machines a `purchaseCostCents` field (`scenario.ts:355-378`).
- Route machine sales through `lienSaleGuard` and a counterparty reputation update (or document that machines have no buyer-standing channel), and either delete `equipment-acquisition.ts` or rewrite `sellMachine` to derive proceeds from the engine quote and post through the ledger, then add a tool-level test.

## Evidence

Source-verified: `registry/machinery.ts:18-33,477-577,1346,1431,581-582`; `machinery-auction.ts:111-279`; `machinery.ts:243-255,926-979`; `scenario.ts:355-378`; `lender.ts:483-492`; `markets.ts:173,1106`; `market-channels.ts:220`; `equipment-acquisition.ts:1-59` plus test-only caller traces. The single seed-1 noop probe observed no sale tool. [[lat.md/tool-domains#Result codes]]
