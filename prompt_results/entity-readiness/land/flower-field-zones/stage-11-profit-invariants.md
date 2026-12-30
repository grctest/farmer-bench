# Stage 11 — Profit, invariants and repeatability

**Verdict for this stage: Partially functional (source-verified); economic result not re-probed.**

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Per-zone cut labour posts once per cut | pass | `postFlowerCutLabour` keyed by crop/year/cut/scope `${fieldId}:${zoneId}` (`crop-zone-commit.ts#settleZoneFlowerCutLabour`, line 933) |
| Zoned cut labour reaches the ledger | pass | `postLedgerEntry` debit `labor` / credit `cash` when no posting exists, else the posting is ledgered by `postFlowerCutLabour` |
| Zoned lots included in inventory NAV | pass | inventory lot is a normal `InventoryLot`; `computeNav` sums inventory (`src/farmbench/engine/scoring.ts#computeNav`, line 1141) |
| Zoned standing crop reaches NAV | pass | `scoring.ts` line 1586 calls `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` |
| Flower enterprise budget | pass (partial cutCount) | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` aggregates ledger-settled revenue + labour/cooler/packing/cull; `cutCount = Math.max(fieldCuts, postedCuts)` where `fieldCuts` reads only `field.cropStand` (0 on zoned fields) and `postedCuts` counts distinct cut numbers, so a 3-zone × 4-cut field reports 4 not 12 (FFZ-09) |
| Year-boundary persistence | pass | `flowerCutCycleForYear` resets counters at the year boundary; `assertFlowerCutRolloverReplay` guards; invariants re-check on read |
| Cooler / grading cost | pass | cooler allocation in `flowerEnterpriseBudget`; `flowerCoolingGate` enforced at commit |
| Lot settlement outlets | pass | florist channels enforce unit/grade gates (`market-channels.ts`); cull disposal costed |

## Economic result

**Not re-probed.** No fixed-seed 365-day run was executed. Source establishes the
settlement plumbing (per-zone labour posting, bunch revenue, cooler/packing/cull
cost, NAV) but not whether a fixed-seed season is profitable. Generic reference
profitability is explicitly not used as evidence.

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Per-zone margin flow | `get_flower_enterprise_budget` | yes | commit + Night | labour/revenue/cost lines | budget tool | ledger + NAV | yes across years |

## Trace

- Revenue: `cropRevenueCents` from sale ledger postings (`flower-enterprise.ts`).
- Cost: per-zone cut labour postings + cooler allocation + packing + cull loss.
- NAV: `computeNav` (inventory + growing crop via `zoneCropValues`) and
  `computeDetailedNav`.
- Invariant: `assertStateInvariants` after each tick and read.
- Evidence class: source-verified; economic result unprobed.

## Repeatability

Two seasons are mechanically supported: zones persist, the cut ledger rolls over
at day 365, and per-zone history is retained (bounded to 4 seasons). A second
season's cut parity and soil quality persistence is not runtime-verified.
