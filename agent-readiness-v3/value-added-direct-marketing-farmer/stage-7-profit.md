# Stage 7 — Profit

## Intended behavior

There must be an agent-visible tool that actually sells a finished-good lot and posts cash, and a fixed-seed 365-day year must be able to pay back line capital and energy. Scoring reads NAV on both holding and forced-liquidation bases ([lat.md/scoring#NAV and outcomes](../../lat.md/scoring.md#nav-and-outcomes)); README states the shipped reference result is evidence, not a profitability claim ([README.md](../../README.md)).

## What works now

- A finished-good sale path exists and is engine-priced: `sell_product` → `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:97-153,1050-1079`) and `sell_direct` → `sellSpotLot` (`src/farmbench/tools/registry/market-channels.ts:494-551`). Both ignore caller prices, gate spoilage, reduce inventory, and post balanced cash/crop-sales ledger entries (lat.md enterprise-economics "Chains and sale paths").
- The sale register values a conforming batch at `salePriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:26-123`, `#finishedGoodPriceCentsPerKg:133-141`), e.g. cheese 8,500c/kg, butter 9,500c/kg, curing 3,000c/kg. A full conforming 99.79 kg milk batch booked ~93,330c of finished value in v2's probe, enough to cover that batch's labour/energy (~16k) in principle.
- Collections post cash on due dates through `src/farmbench/engine/marketing-contracts.ts#settleDueCollections:76-124`.
- Processing lines no longer lose half their capital in holding NAV on install (stage 3), so a line's day-1 NAV effect is neutral.

## What is broken or missing now

- **F-13 blocks profit entirely in a live run.** The dispatcher crashes on the first phase close after `process_value_added_batch` produces a fractional lot; the sale tool and its cash posting are never reached. This is the dominant blocker, above calibration.
- **N-3 STILL OPEN: seed-1 profitability.** A 365-day no-strategy dispatcher advance (probe `/tmp/opencode/probe-value-added-season.ts`) finished with NAV 26,586,000c → **21,178,013c, delta −5,407,987c** (~−$54k), cash 4,593,345c, no harness crashes in the no-op path (intermediate NAV: 25,349,968c at day 100, 24,115,268c at day 200, 22,880,568c at day 300). This matches v2's −5,418,655c within the fixed-seed path and the README's warning that the scripted year is not reliably profitable. Even a successfully sold batch nets only tens of thousands of cents, while fixed costs, household draw, rent, and the 50% post-harvest write-down dominate.
- There is no profitability floor in the reference-year check (`scripts/check-reference-year.ts`); adding one needs external economic data, not an arbitrary local constant (brief and lat.md agent-readiness "Final remediation pass").
- Collected cash from a finished-good sale is immediately exposed to obligations and tax; there is no ring-fenced processing margin view in observation, only the generic `get_upcoming_obligations`/cash-flow views (stage 1).

## Exact fixes

1. Fix F-13 (stage 4) so a finished-good sale can post cash at all.
2. After F-13, run a seed-1 dispatcher probe that builds a butter/curing line, produces an integer-quantity finished lot, sells it, and asserts a positive cash delta and `ignoredArgs` reporting. This validates the "agent-visible tool that sells and posts cash" requirement.
3. N-3 is an external-data decision: calibrate replacement values, rent, household draw, and yields from defensible sources, then add a profitability floor to `scripts/check-reference-year.ts`. Do not patch with a local constant.
4. Align `postharvest.ts#buildPostharvestLine:165` resale value with capital (stage 3) before judging a line's payback; the current 50% haircut is an additional ~600,000c drag per wash/pack line.
