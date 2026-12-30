# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `strawberry` through establishment,
annual prune/thin, any bearing harvest and sale, NAV and removal, then repeat
into a second year to prove age, history and block structure persist and
`assertStateInvariants` holds. Report technical support and economic viability
separately; never infer profitability from one seed.

## Design intent (docs)

`lat.md/scoring.md` L9–23 and `lat.md/finance.md`: NAV is the scored outcome;
structures carry recorded resale; block assets are part of NAV. `lat.md/crops.md`
L146–150: established blocks contribute NAV and can be harvested/removed.
`lat.md/invariants.md` L23: block state is bounded in the crop/animal-care pass.

## Trace — fixed-seed year (source-derived; not probed)

Fixed identity: seed `scenario-farm-year` (`farm-year-1y`), ruleset `realism_v1`,
opening `standard` (40-acre `F-001`, 10,000,000¢ cash + 5,000,000¢ operating
line), horizon 365 days (1 crop year).

1. **Establish** `strawberry` on `F-001` with `open_center`:
   - cost = 40 × 600,000 × 1 = 24,000,000¢ (spur_pruned 22,080,000¢) —
     **exceeds 15,000,000¢ available liquidity** → `INSUFFICIENT_FUNDS` on the
     canonical opening (F-09). A smaller field or liquidated assets is required
     to run the rest of this trace.
   - success: `equipment` debit / `cash` credit once; structure
     `PERENNIAL-F-001` at condition 100, resale = cost; NAV unchanged in total
     (cash→structure).
2. **Prune** in days 1–60 or 340–365: 40 × 12,000 = 480,000¢ (`labor`/`cash`);
   sets `lastPruneSeasonStartYear`; clears any frost injury.
3. **Thin** in days 90–150: 40 × 18,000 = 720,000¢; sets `cropLoadPct` (target
   75) and `lastThinYearIndex`.
4. **Harvest** after day 1 (strawberry bearing age 1):
   - quality factor = (0.25 + 1/1.5) × 1 × 1 × 1 × noise(0.97–1.00) ≈
     0.889–0.917 → US No. 1 (grade factor 1);
   - yield = 40 × 14,000 × factor ≈ 497,800–513,500 lb;
   - unhaircut = yield × 110 ≈ 54,758,000–56,485,000¢;
   - after 50% provisional haircut → ≈ 27,379,000–28,242,000¢;
   - lot `FRUIT-F-001-0`, `provisional: true`,
     `provisionalConstantId: 'perennial-fast-bearing-yield-price'`;
   - `lastPerennialHarvestYearIndex = 0`; yield history row score ≈ 0.889–0.917.
5. **Sell** the lot: `sell_perennial_fruit` posts `cash`/`crop_sales` once at
   ≈ 27.4–28.2M¢, consumes the lot, returns `priceCentsPerUnit =
   round(valueCents / quantity)`.
6. **NAV after harvest/sale:** structure still carries full 24,000,000¢;
   cash rose by ≈ 27.4–28.2M¢ minus 1.2M¢ care; NAV increases accordingly.
   Removal would credit `salvageValueCents` = structure resale, but a same-year
   harvest triggers `sameYearRemovalChargeCents`, zeroing salvage and removing
   the structure at no cash credit (anti-free-option).
7. **Repeat into year 1:** block persists (`establishedYearIndex` 0, age 2),
   structure persists, `yieldHistory` persists (bounded 4),
   `lastPerennialHarvestYearIndex` 0 allows year-1 harvest; the year-1 factor
   base is `0.25 + 2/1.5 = 1.583` clamped to 1.2 × noise; yields up to +20%
   above the profile. `recordBlockYield` records year-1 score; skipped prior
   years can be backfilled.
8. **Invariants:** `assertStateInvariants` → `assertCropAnimalCareState`
   (`invariants-extra.ts` L582–598) validates crop/training ids, day 1..365,
   crop load 0..100, history ≤4 and score 0..1. `assertSummaryInvariants`
   checks ledger-cash equality every tick.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Establishment cost and ledger/structure | `perennial-blocks.ts` L278–292, L397–509 | source-verified |
| Prune/thin charges | L511–563, L565–609, L611–645 | source-verified |
| Harvest factor/grade/value | L961–1118 | source-verified |
| Provisional haircut carried to sale | L1053–1115; L1124–1254; registers | source-verified |
| Block/field state persists across years | `PerennialBlockState`; no tick wipe; `field-state` L302–313 | source-verified |
| Invariants bounded | `invariants-extra.ts` L582–598; `invariants.ts` L256 | source-verified |
| Idempotent guards persist across year boundary | `lastPruneSeasonStartYear`; `lastPerennialHarvestYearIndex` | source-verified |
| Canonical opening liquidity shortfall | `scenario.ts` L80–81, L704; profile L192; factors L241–252 | source-verified → F-09 |
| Dead disease/skip terms | see F-02, F-03 | source-verified |

## Technical support vs economic viability

- **Technical support:** source-wired end to end for the happy path (expose →
  establish → prune/thin → bear → harvest → grade → sell → NAV → remove), with
  real persistence and invariants. Gaps: F-01 (refused lot NAV/disposal),
  F-02 (dead disease term), F-03 (skipped-year caller), F-04 (skipped thinning).
- **Economic viability (source-derived, not probed):** first-year margin on a
  1-acre strawberry is thin (≈ 654–676k¢ against 600k¢ establishment + 30k¢
  care after the 50% provisional haircut). On the canonical opening the entity
  is unreachable without liquidation (F-09). One seed cannot establish
  profitability; do not generalise.

## Gate checklist

- Repeatable: PASS in code — second year retains age/history/structure; guards
  reset per season/year.
- Economical: PARTIAL — thin margin; canonical-opening unreachable.
- Invariants: PASS.
- Runtime: NOT PROBED.

## Outcome

**Partially functional** overall. Evidence class: `source-verified` plus
source-derived arithmetic; no runtime claim. No blocker to code review: the
only blocker to a live probe is the absence of operator authorisation.

