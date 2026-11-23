# Stage 6 — Auction tools

All three auction actions must be exposed through the public tool surface, schema-reachable by a typed agent, and must use the engine quote rather than a caller price. They are. `auctionToolEntries` (`src/farmbench/tools/registry/machinery-auction.ts:21`) is registered, the seed-1 `listTools` probe found all three names, and the settle handler ignores caller-supplied `priceCents`/`hammerCents` in favour of `auctionRealisedGrossCents`. The caller-price rejection requirement is satisfied.

## What works

- Exposure chain is complete: `auctionToolEntries` (`machinery-auction.ts:21`, entries at `:25`, `:111`, `:284`) → spread into `machineryToolEntries` (`registry/machinery.ts:581`) → spread into the canonical ordered registry (`registry.ts:162`). Seed-1 probe: `listTools({phase:'morning'})` reported `list_machine_auction EXPOSED`, `settle_machine_auction EXPOSED`, `relist_machine_auction EXPOSED`. [[lat.md/tool-domains#Registry groups]]
- Schema reachability: `input-schema-fallbacks.json` lists `machineId`/`machine_id` and `reservePriceCents`/`reserve_price_cents` for `list_machine_auction`, `listingId` for `settle_machine_auction`, and `listingId`/reserve keys for `relist_machine_auction`; `TOOL_ARG_KEYS_BY_NAME` loads these at `input-schema-fallbacks.ts:11-13`. [[lat.md/tool-domains#Schema fallbacks]]
- **Caller price is rejected (ignored).** `settle_machine_auction` reads only `listingId` (`machinery-auction.ts:118-119`); there is no price argument, and the gross comes solely from `auctionRealisedGrossCents` (`:157-165`). The seed-1 probe called settle with `priceCents: 999_000_000` and `hammerCents: 999_000_000` and still got engine `grossCents 360944`. The sibling direct-sale path has an explicit anti-mint test: `tool-dispatcher-continued.test.ts:488-505` passes `proceedsCents: 900_000_000` to `sell_machine` and asserts the engine-derived `proceedsCents 2_022_000`, `grossCents 2_100,000` and a balanced ledger. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- `MACHINE_IN_USE` is enforced via `boundMachineIds` (`scheduler/work-orders.ts:1253-1265`) at `machinery-auction.ts:47-49` and `registry/machinery.ts:492-498`. The seed-1 probe with a reserved work order returned `MACHINE_IN_USE` from `list_machine_auction`. [[lat.md/tool-domains#Result codes]]
- Domain result codes map to `rejected`/`OK` as expected (`tools/tool-codes.ts:220`; `registry-types.ts#toolStatusForCode`). [[lat.md/agent-readiness#Post-v2 remediation pass (current implemented state)]]

## What is broken or missing for an AI agent

- **Caller price is ignored, not rejected with a diagnostic.** Passing `priceCents` to `settle_machine_auction` silently does nothing (`:118-119`); a provider that believes it negotiated a price gets no `CALLER_PRICE_IGNORED` notice. This is safe against minting but confusing for an agent debugging a surprising hammer.
- **`boundMachineIds` excludes `proposed` and `queued` orders** (`work-orders.ts:1256-1262`). A machine referenced by a queued order can be auctioned and removed, leaving that work order pointing at a missing machine. The "live work order" guard is correct for reserved/active/paused, but not for queued intent. [[lat.md/tool-domains#Work-order tools]]
- **No dry-run preview.** `DRY_RUN_DOMAINS` covers machinery (`tool-domains.md`), but the auction tool definitions carry no hand-written schema and no explicit dry-run branch; the agent cannot preview a hammer/reserve outcome before committing the listing beyond the read-only quote that does not exist (Stage 1).

## How to fix

- Add explicit rejection data when a caller sends `priceCents`/`hammerCents`/`proceedsCents` to an auction tool: return `code:'CALLER_PRICE_IGNORED'` with the engine-derived `grossCents`, so the authority of the quote is visible rather than silent.
- Widen `boundMachineIds` (or add an auction-specific check over `state.workOrders`) to include `proposed`/`queued` orders, or reject such an auction with a rejection naming `activate_work_order`/`cancel_work_order` as the enabling tool. [[lat.md/tool-domains#Work-order tools]]
- Give `list_machine_auction` a hand-written closed schema with `dry_run` support and a read-only preview that returns `auctionRealisedGrossCents` for the current day. [[lat.md/tool-domains#Dry run]]

## Evidence

Source-verified: `machinery-auction.ts:21,25,111,118-119,157-165,284,47-49`; `registry/machinery.ts:581,492-498`; `registry.ts:162`; `input-schema-fallbacks.ts:11-13` + `input-schema-fallbacks.json`; `scheduler/work-orders.ts:1253-1265`; `tool-codes.ts:220`; `tests/unit/runner/tool-dispatcher-continued.test.ts:479-505`. Seed-1 probe: three tools EXPOSED; caller prices 999,000,000 ignored (engine gross 360,944); reserved work order → `MACHINE_IN_USE`. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
