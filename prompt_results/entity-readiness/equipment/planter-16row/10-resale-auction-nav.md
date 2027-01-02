# 10 — Resale, auction and NAV

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Condition resale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | `round(fullConditionValueCents × condition / 100)`, floored at 0 | source-verified |
| Realistic resale | `withRecomputedResale` → `realisticResaleValueCents` → `appraisalResaleCents` (`engine/transaction-friction.ts`) | wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears×0.05)`, haircut `0.25`; leased = 0 | source-verified |
| Auction gross | `auctionRealisedGrossCents` | `appraisalResaleCents(...)` with ±10% noise | source-verified |
| Commission/transport | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15000` | settlement nets `gross − round(gross×0.03) − 15000` | source-verified |
| Relist | `AUCTION_RELIST_COST_CENTS = 7500` | charged once on a failed sale; relist does not re-charge | source-verified |
| Sell gates | `sell_machine` | `LEASED_MACHINE`, lien, `MACHINE_IN_USE`, hygiene; single post | source-verified |
| Auction tools | `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` | reserve vs gross; failed sale handled | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | machinery NAV = sum `resaleValueCents`; receivables included | source-verified |
| Lease return | `repossessExpiredLeases` | leased planter leaves NAV at expiry | source-verified |
| Single post | ledger once keys | a replay across a tick/year boundary cannot double-post | source-verified |

## Findings tied to this stage

- **F-P16-05** (Low) — three exported auction constants are dead:
  `AUCTION_HOURS_SCALE = 4000`, `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`,
  `AUCTION_MIN_AGE_FACTOR = 0.4`. The live auction path uses the shared
  `appraisalResaleCents` (5000-hour scale, 5%/yr aging, 0.4 floor, 0.25 haircut).
  The prompt's "4%/yr depreciation with a 0.4 floor" matches the dead constants,
  not the live math.
- **F-P16-08** (Medium) — a used planter's `fullConditionValueCents` is the new
  list price (6.5 M c). At purchase condition 58 with 2000 hours the appraised
  resale is ~1.7 M c against a 3.41 M c purchase price.

## Verdict rationale

Resale, auction netting, relist cost, NAV inclusion, lease return and
once-only posting are all live. The dead constants and the used-basis NAV are
drift, not a broken disposal loop.

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
