# Stage 2: Seeded opening and live tick

Confirm the arena is created at run open and advanced only on the canonical completed clock, from seed-derived economics.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`competitorOpeningEconomics:51-73` derives `noise = competitorJitter(seed:id)`, NAV = `max(0, round(starting_nav_cents × (1 + noise×0.02)))`, `standing = round(50 + noise×5)`, `cash = round(nav × (aggressive ? 0.12 : 0.22))` — no farm state. `createCompetitorSystem:159-230` early-returns when `lastUpdateYearIndex/lastUpdateDay` match the completed clock (`:169-174`), then applies `DAILY_RETURN_BPS` (conservative 2 / balanced 3 / aggressive 5) plus custom-work bps, capacity bps and seeded phase noise. Wiring: `systems.ts:211-212`, `facade.ts:288-291`, `dispatcher.ts:459-463`, `tick.ts:39`. `advanceCompetitorArenaState:287-295` is re-exported for validity only.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `public/engine.ts:262,405` | Named helpers exported but not player tools | source-verified |
| Reachable | `facade.ts:164-172` | Arena present before first tick | source-verified |
| Executed | `createCompetitorSystem.run:165-228` | One NAV/cash update per completed clock | source-verified |
| Effective | `DAILY_RETURN_BPS:35-41`, `competitorJitter:45-48` | Deterministic bounded return from seed and catalog only | source-verified |
| Observable | `lastUpdateDay` in `get_competitors` payload (`advanced-systems.ts:2040-2041`) | Tick timestamp disclosed | source-verified |
| Settled | `elevatorSlots` modulo-365 ids (`:118-136`) | Slots survive the year boundary | source-verified |
| Repeatable | `canonicalHash` in `competitorJitter:46` | Same seed/clock yields same jitter | source-verified |

## Stage verdict

**Partially functional.** Canonical tick is live; the named advance helper is a validity wrapper (see findings).
