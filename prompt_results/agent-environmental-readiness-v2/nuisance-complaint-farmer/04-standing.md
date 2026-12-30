# 4. Standing

## Scope

`adjustNeighbourStanding`, `communityStandingMultiplier` — does a standing dock
translate into real economics?

## What works (runtime-probed)

- **Bounded, deterministic mutation.** `adjustNeighbourStanding`
  (`src/farmbench/engine/community.ts:553`) clamps to 0–100 and records
  `lastInteractionDay`; unknown neighbours are a no-op; +500 clamps to 100,
  −500 to 0 (probed).
- **Multipliers are published and monotonic.** Probed table:
  standing 0 → 0.95/1.05, 50 → 1.00/1.00, 100 → 1.05/0.95
  (`communityStandingMultiplier` = 0.95 + s/1000 for sales;
  `communityTermsMultiplier` = 1 − (s−50)/1000 for purchases). Bands: hostile
  <15, strained <35, neutral <65, friendly <85, ally ≥85.
- **Standing is a real NAV bucket.** `environmentalQualityBreakdown`
  (`src/farmbench/engine/scoring.ts:656`) books
  `(pricedStanding − 50) × 400` cents per neighbour, where donated standing is
  neutralised. One max-magnitude odour complaint (50→41, −9 points) moved
  `standingCents` 0→−3,600 and holding NAV 22,137,700→22,134,100 (−$36) in the
  probe — exactly $4/point, live inside `computeNav`, not a display number.
- **The dock reaches the score.** `computeNav` (holding basis) adds
  `environmentalQuality` at par (`RAW_HAIRCUTS.environmentalQuality: 1`); the
  forced-liquidation basis sets that bucket to 0, so a positive standing credit
  is book-only (by design, per `scoring.ts:1152` "no outlet sells it").
- **USDA-style conduct read.** `communityConductScore`
  (`community.ts:1858`) goes into `externalities.communityConduct`
  (`observe-views.ts:3104`), and the runner policy for this prompt
  (`lifecycle-drivers-environmental.ts:1115`) declares the careful arm at
  standing 95 and the control arm at 15 on the "neighbour standing" seam.
- **Standing also reaches prices and access.** Beyond the NAV book: neighbour
  trades (stage 6), the co-op premium band (friendly ≥65), land-auction
  neighbour bids (`lease-engine.ts:859`, `standingFactor = 0.88 + s/100`,
  i.e. 0.88–1.08), agritourism revenue (`diversified-enterprises.ts:680`), and
  the opt-in spray bill multiplier (`work-order-planning.ts:559`).

## What is broken or missing for an AI agent

1. **The spray bill multiplier is opt-in and off by default.** It only applies
   when `runConfig.sprayStandingPricingEnabled` is set
   (`src/farmbench/engine/run-config.ts:342`, CLI `--spray-standing-pricing`).
   In a default run, a complaint does not change spraying cost at all.
2. **Standing is a single undifferentiated lever across all six complaint
   kinds** — the taxonomy stage shows the only kind-level difference is the
   5/6/7-point band. There is no per-kind fine, access revocation or contract
   consequence.
3. **No publication of the NAV conversion in state reads.** An agent sees
   `standing`/`pricedStanding`/`band` but not the $4/point conversion, so the
   profit consequence of a 6-point dock is invisible unless it reads `scoring`.
4. **A neighbour can be docked on purpose.** `file_complaint` is farm→neighbour
   and lowers the neighbour's standing, which lowers that neighbour's *buy*
   terms multiplier (cheaper inputs) and their lease-auction bid. An agent can
   harvest the price benefit while paying only the $4/point book.
5. **`communityStandingNavHint` is exported with zero callers**
   (`community.ts:1865`) — dead helper.

## Fixes (file/symbol level)

- `src/farmbench/engine/run-config.ts:342` — consider defaulting
  `sprayStandingPricingEnabled` on, or document it as a required prompt flag.
- `src/farmbench/engine/community.ts:1520` — add
  `standingCentsPerPoint: 400` and `neutralStanding: 50` to the community
  observation block.
- `src/farmbench/engine/community.ts:1865` — delete or wire
  `communityStandingNavHint`.
- `src/farmbench/engine/community.ts:193` — if per-kind consequences are wanted,
  give each kind its own ledger leg.

## Evidence

- `probes/probe-standing.seed1.out` — multiplier table at 0/15/25/35/50/65/85/100,
  single complaint NAV delta, daily complaint trace 50→0, clamp/no-op checks.
