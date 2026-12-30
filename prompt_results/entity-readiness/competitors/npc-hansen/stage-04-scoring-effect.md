# Stage 4 — Scoring effect

Does `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` price NPC capacity into scoring
only when the arena is live, and does an absent arena stay bit-identical?

**Result: Partial (source-verified).** The lever is live and arena-gated, but it
is not the single NAV authority: `computeNav`-based surfaces and the forced
liquidation payout omit it (**NH-M1, Medium**). No runtime probe.

## Evidence matrix

| Requirement | Public surface / predicate | Handler & engine mutation | Persisted state / invariants | Observation / alert | Ledger & NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| Published rate | — | `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` | — | — | — | `src/farmbench/engine/competitor-arena.ts#NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` | `source-verified` |
| Occupancy authority | — | `npcCapacityOccupancyRatio(arena)` = Σbooked / Σcapacity over `elevatorSlots`; `0` when arena undefined or capacity ≤ 0 | — | — | — | `src/farmbench/engine/competitor-arena.ts#npcCapacityOccupancyRatio` | `source-verified` |
| Adjustment authority | — | `npcCapacityNavAdjustmentForArena(arena, navTotalCents)`: `0` when nav ≤ 0 or occupancy ≤ 0; else `bps = round(occ × 20)` and `−round(nav × bps / 10 000)` | — | — | — | `src/farmbench/engine/competitor-arena.ts#npcCapacityNavAdjustmentForArena` | `source-verified` |
| Terminal scoring | `scoreFarmRun` (terminal, holding/forced, bankruptcy gate) | opening adjustment hard-coded 0; terminal adjustment computed on `terminalBasis` and added via `withNpcCapacityAdjustment`; bucket `npcCapacityAdjustmentCents` in `navAssetTotalCents` | — | — | NAV only (no ledger entry); holding bases carry it | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#npcCapacityNavAdjustmentCents`, `#withNpcCapacityAdjustment` | `source-verified` |
| Live NAV views | `get_nav_breakdown`, `get_observation.finance.navCents` | `navFor` / `withNpcCapacityAdjustmentForState` add the same adjustment to both holding and forced | — | `get_nav_breakdown` publishes `npcCapacityAdjustmentCents`; `get_observation` reads `terminalNavCents` → `scoreFarmRun` | NAV only | `src/farmbench/engine/state/nav.ts#navFor`, `src/farmbench/tools/registry/observability.ts#getNavBreakdown`, `src/farmbench/engine/observe.ts#buildObservation` | `source-verified` |
| Relative ranking agrees | `get_competitors.relativeNavRows` | `relativeNavRanking` applies `npcCapacityNavAdjustmentForArena` to the farm NAV before sorting | — | rank rows | NAV only | `src/farmbench/runner/competitors.ts#relativeNavRanking` | `source-verified` |
| NPC capacity into NPC return | — | `advanceCompetitorDayEconomics` adds `customWorkBps = round(bookedCapacityUnits / 5000 × 20)` (7 bps/day for `npc-hansen`) plus a bounded capacity term | — | — | persisted NPC NAV | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorDayEconomics` | `source-verified` |
| Absent arena is neutral | — | `npcCapacityOccupancyRatio(undefined) = 0` → adjustment `0`; `withNpcCapacityAdjustment` returns the same object when the adjustment is 0 | — | — | bit-identical | `src/farmbench/engine/scoring.ts#withNpcCapacityAdjustment`, `src/farmbench/engine/competitor-arena.ts#npcCapacityOccupancyRatio` | `source-verified` |
| Single NAV authority | `get_observation` vs dispatcher receipt vs credit vs settlement | `facade.ts#computeNavSnapshot`, `tools/registry/finance.ts` underwriting, `engine/finance/lending-night.ts` covenant check and `engine/scoring.ts#terminalSettlementPayout` read raw `computeNav`/`forcedLiquidationBreakdown` | — | — | two different NAV figures for the same state | `src/farmbench/engine/facade.ts#computeNavSnapshot`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | `source-verified` (defect NH-M1) |

## Source-derived numbers for the shipped catalog

- `occupancy = 7 × 4000 / (7 × 5000) = 0.80`
- `bps = round(0.80 × 20) = 16`
- terminal adjustment = **−16 bps of terminal NAV** (e.g. −1,600 c per 100,000 c)
- `npc-hansen` daily return build: `2` (conservative) + `7`
  (`customWorkBps`) + `12` (`min(20, 3 + 6 + 3)` capacity band) + `noise ∈ [−2,2]`
  + `marketReturnBps ∈ [−50,50]`

The adjustment is deliberately charged once at settlement: `scoreFarmRun`
hard-codes the opening adjustment to 0, so the opening mark is the start-of-run
holding value.

## Inconsistency (NH-M1)

Multiple NAV readers bypass the adjustment:

- `src/farmbench/engine/facade.ts#computeNavSnapshot` (used for dispatcher
  receipts `navCentsBefore` and the provider prompt's `navCents`);
- `src/farmbench/tools/registry/finance.ts` underwriting (debt-to-asset, DSCR);
- `src/farmbench/engine/finance/lending-night.ts` covenant and insolvency tests;
- `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (forced-liquidation
  payout) uses `forcedLiquidationBreakdown` directly;
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` counterfactual NAV
  bases.

With the shipped arena that is a 16 bp gap between the score/settlement mark
and the operational/credit mark. It is bounded and never mints or destroys
cash; it is a single-authority defect, not a money mint.

## Ledger

No ledger entry is posted for the NPC adjustment: it is a scoring mark, not
cash. Forced-liquidation payout remains a ledger posting built from the
unadjusted forced NAV (see NH-M1).
