# Stage 2 — Auction tools

The prompt suspected the registry might expose only `get_land_auctions` with no live settle route. That suspicion is **not** borne out: `landAuctionsToolEntries` registers three tools, including an atomic bid-and-settle action, and they are wired into the canonical registry with normalized aliases and exposed fallback schemas. Reachability is genuine; the gaps are in what the tools reveal (stages 1, 3, 4) and what price they trust (stage 6).

## What works

- `landAuctionsToolEntries` is a real exported array (`src/farmbench/tools/registry/land-auctions.ts:88-90`) imported at `src/farmbench/tools/registry.ts:53` and spread at `:179` into the single ordered registry; there is no second or shadowing registration of these names. [[lat.md/tool-domains#Registry groups]]
- Three actions are exposed: `get_land_auctions` (read, phase `'*'`, `:94-97`), `bid_on_land_auction` (mutation, phase `'M/A/E'`, `:169-174`), and `request_rent_renegotiation` (mutation, phase `'M/A/E'`, `:458-462`). The bid tool performs bid validation, neighbour-bid computation and settlement in one invoke (`:175-452`), so no separate settle route is needed.
- The dispatcher can normalize persisted arguments: aliases `auctionId`/`auction_id` and `bidCents`/`bidCentsPerAcre`/`bid` are declared at `src/farmbench/tools/registry.ts:284-287`, and `normalizeToolArgKeys` applies them at the invoke boundary ([[lat.md/tool-domains#Argument normalization]]).
- A native tool caller can actually send those arguments: the generated fallback schema entry for `bid_on_land_auction` in `src/farmbench/tools/input-schema-fallbacks.json` includes `auctionId`, `bid`, `bidCents`, `bidCentsPerAcre`, and `request_rent_renegotiation` includes `leaseId` and the rent keys; the loader is `src/farmbench/tools/input-schema-fallbacks.ts:11-13,389-396`. [[lat.md/tool-domains#Schema fallbacks]]
- The tools are not merely published helpers: unit tests invoke them through `createSession` → `invokeTool` (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:110-180`), which is the same dispatcher entry the agent uses. [[lat.md/tool-catalog#Money and risk]]

## What is broken or missing for an AI agent

- **The bid tool hard-codes auction identity to catalog lots.** `bid_on_land_auction` looks up `context.catalog.landAuctions.auctions` (`land-auctions.ts:178-183`) and rejects any other id with `UNKNOWN_AUCTION`. An agent cannot create or discover a lot through the tool surface; only the two catalog lots exist (`auctions.json:3-28`).
- **No `get_auction_bids` or quote tool.** The read tool returns lot metadata (`land-auctions.ts:137-162`) but nothing the agent can use to derive a competitive sealed bid, which forces a blind bid on the first attempt.
- **Renegotiation is duplicated.** A second standing-based path `negotiate_lease` exists in `src/farmbench/tools/registry/community.ts:524-533` with different acceptance logic (landlord score ≥65 at `:559-562`) from the cycle-based `request_rent_renegotiation` (`land-auctions.ts:492-505`). An agent can get contradictory outcomes for the same lease depending on which tool it picks.
- **No enabling tool on any auction alert**, because there is no auction alert at all (stage 1).

## How to fix

- Keep the three registrations (they are correct) and add a read-only `get_auction_bids` tool that returns `commodityCycleIndex`, derived reserve and projected neighbour bids for a lot id, with `enablingTool: 'bid_on_land_auction'`.
- Converge `negotiate_lease` and `request_rent_renegotiation` onto `renegotiateLeaseRent` (`src/farmbench/engine/lease-engine.ts`) so one rent rule applies regardless of entry point, or document them as distinct products and label them in their descriptions.
- Add a dispatcher-level test asserting `listTools()` contains all three auction tools in the expected phase windows, so a future regression to read-only cannot slip through.

## Evidence

Source-verified: `src/farmbench/tools/registry/land-auctions.ts:88-97,169-174,175-452,458-462,492-505`; `src/farmbench/tools/registry.ts:53,179,284-287`; `src/farmbench/tools/input-schema-fallbacks.ts:11-13,389-396`; `src/farmbench/tools/input-schema-fallbacks.json` key `bid_on_land_auction`; `src/farmbench/tools/registry/community.ts:524-533,559-562`; `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:110-180`. No live model provider used; seed-1 driver probe did not dispatch auction tools.
