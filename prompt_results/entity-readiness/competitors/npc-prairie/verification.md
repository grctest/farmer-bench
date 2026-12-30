# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime dispatcher probe was run; no source, test, catalog, config or
`lat.md/` file was modified.

## Audit parameters

| Parameter | Value |
|---|---|
| Seed | `npc-prairie-audit-2026-12-28` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1 crop year (1,460 phase ticks) |
| Runtime probe | **not performed** (requires explicit operator authorization) |

## Source symbol anchors

| Symbol | File | Present | Exported | Live call site(s) | Evidence class |
|---|---|---|---|---|---|
| `competitorOpeningEconomics` | `src/farmbench/engine/competitor-arena.ts:163` | yes | yes | `createCompetitorArenaState`, `runner/competitors.ts:56` | source-verified |
| `createCompetitorSystem` | `src/farmbench/engine/competitor-arena.ts:331` | yes | yes | `facade.ts:317`, `dispatcher.ts:466` | source-verified |
| `advanceCompetitorArenaState` | `src/farmbench/engine/competitor-arena.ts:544` | yes | yes | `createCompetitorSystem`; `perennial-provisional.test.ts` | source-verified |
| `advanceCompetitorDayEconomics` | `src/farmbench/engine/competitor-arena.ts:430` | yes | yes | `advanceCompetitorArenaOneDay`, `runner/competitors.ts:98` | source-verified |
| `DAILY_RETURN_BPS` | `src/farmbench/engine/competitor-arena.ts:97` | yes | yes | `advanceCompetitorDayEconomics`; re-export `runner/competitors.ts:20` | source-verified |
| `clearSharedMarket` | `src/farmbench/runner/competitors.ts:172` | yes | yes | `advanced-systems.ts:3150`, `validity/competitors.ts:37` | source-verified |
| `shareArenaCapacity` | `src/farmbench/runner/competitors.ts:234` | yes | yes | `advanced-systems.ts:3103` | source-verified |
| `relativeNavRanking` | `src/farmbench/runner/competitors.ts:284` | yes | yes | `advanced-systems.ts:3156`, `validity/competitors.ts:37` | source-verified |
| `npcCapacityNavAdjustmentCents` | `src/farmbench/engine/scoring.ts:1367` | yes | yes | `scoreFarmRun`, `navFor`, `withNpcCapacityAdjustmentForState` | source-verified |
| `npcCapacityNavAdjustmentForArena` | `src/farmbench/engine/competitor-arena.ts:48` | yes | yes | `npcCapacityNavAdjustmentCents`, `relativeNavRanking` | source-verified |
| `npcContractorSharePct` | `src/farmbench/engine/competitor-arena.ts:81` | yes | yes | `hire-contractor.ts:179` | source-verified |
| `competitorElevatorQueueUnits` | `src/farmbench/engine/competitor-arena.ts:215` | yes | yes | `elevatorSlots`, `competitorQueueBuForAbsoluteDay` | source-verified |
| `competitorQueueBuForAbsoluteDay` | `src/farmbench/engine/competitor-arena.ts:242` | yes | yes | `competitorQueueBuForDay` (`logistics.ts:330`) | source-verified |
| `competitorArenaSummary` | `src/farmbench/engine/competitor-arena.ts:359` | yes | yes | `get_competitors`, `observe-views.ts` | source-verified |
| `publicCompetitorRows` | `src/farmbench/engine/competitor-arena.ts:344` | yes | yes | `get_competitors` | source-verified |
| `get_competitors` (tool name) | `src/farmbench/tools/registry/advanced-systems.ts:3064` | yes | n/a (registry entry, `competitorsTool` private) | `advancedSystemsToolEntries:3211` | source-verified |
| `elevatorSlots` (helper) | `src/farmbench/engine/competitor-arena.ts:257` | yes | no (module-private by design) | `createCompetitorArenaState`, `advanceCompetitorArenaOneDay` | source-verified |
| `NPC_ANNUAL_NAV_RETURN_BAND_BPS` | `src/farmbench/engine/competitor-arena.ts:118` | yes | yes | **none** in `src/` (FP-01) | source-verified |

## Source files checked

- `src/farmbench/catalog/data/competitors/competitors.json`
- `src/farmbench/catalog/schemas.ts`
- `src/farmbench/catalog/loader.ts`
- `src/farmbench/catalog/provisional.ts`
- `src/farmbench/engine/competitor-arena.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/clock.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/nav.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/runner/competitors.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/validity/competitors.ts`
- `src/farmbench/public/engine.ts`

## lat.md anchors

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md#Supply shocks and competitors` | yes |
| `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Source-derived arithmetic for `npc-prairie`

| Quantity | Formula | Value |
|---|---|---|
| Catalog acreage / contractor share | `competitors.json:34,40` | 1,120 ac / 55% |
| Opening NAV | `starting_nav_cents × (1 ± 0.02)` | 764.4M–795.6M cents |
| Opening standing | `round(50 ± 5)` | 45–55 |
| Opening cash | `round(nav × 0.12)` (aggressive) | 91.73M–95.47M cents |
| Daily custom-work term | `round(2750 / 5000 × 20)` | 11 bps |
| Daily capacity term | `min(20, 5 + 9 + 2)` | 16 bps |
| Deterministic base daily return | `5 (aggressive) + 11 + 16` | 32 bps/day |
| Daily noise | `competitorJitter(...) × 2` | ±2 bps |
| Daily market term | `competitorMarketReturnBps` | ±50 bps |
| Arena contractor share | `120 / (100 + 120)` | 54.55% (farm 45.45%) |
| Arena elevator pool | `min(5000 − 1000, 6000)` | 4,000 bu/day (farm 1,000) |
| Occupancy ratio | `4000 / 5000` | 0.8 |
| Terminal occupancy NAV adjustment | `round(0.8 × 20)` bps | −16 bps of NAV |
| Projected NPC supply | `round(2000 ac × 0.12)` | 240 bu/day |
| Provisional annual NAV return band | `NPC_ANNUAL_NAV_RETURN_BAND_BPS` | −5,000..35,000 bps |

## Tests inspected (committed-artifact, not executed)

- `tests/unit/engine/enh-competitor-arena-authority.test.ts` — deterministic
  opening, idempotent advance, runner/engine parity, relative NAV, shared
  market.
- `tests/unit/entity-readiness/competitors-elevator-queue.test.ts` — shared
  elevator queue, farm reservation mirror, slot saturation, contractor share
  consistency, NP-04 calendar fact.
- `tests/unit/contractmarket-fixes-elevator-slots.test.ts` — NPC occupancy
  reduces allowance, SLOT_FULL, reservation survives refresh.
- `tests/standing-pricing.test.ts` — every catalog competitor contests the
  shared elevator slots.
- `tests/unit/tools/registry-inventory.test.ts:152` and
  `tests/unit/tools/tool-name-surface.test.ts:141` — `get_competitors` is in the
  registered tool surface.
- `tests/authority-constants.test.ts`, `tests/perennial-provisional.test.ts`,
  `tests/unit/runner/drivers-scenarios-competitors.test.ts`,
  `tests/unit/validity/g2-integration.test.ts` — authority/parity/integration.

## Summary

- Anchors checked: 18
- Missing anchors: 0
- Zero-caller anchors: 1 (`NPC_ANNUAL_NAV_RETURN_BAND_BPS` — FP-01)
- Unexported by design (not defects): `elevatorSlots`, `competitorsTool`
- lat.md references unresolved: 0
- Runtime probes: 0
- Verdict basis: source-verified end-to-end chain + committed tests; open
  Medium/Low reporting gaps; **Partially functional**.
