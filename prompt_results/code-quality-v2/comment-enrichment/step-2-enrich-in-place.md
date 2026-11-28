# Step 2 — Proposed in-place Purpose/Owner/Sync rewrites

Every rewrite below is text-only and must leave the adjacent `// @lat:` line (if any) in place. No value, ordering, or export changes. [source-verified]

## PHASE_WINDOWS — `src/farmbench/engine/clock.ts:19-20`

Current: `/** Phase windows and provisional action budgets. */`
Proposed: Purpose — drives the operator clock and per-phase dispatcher round budget; read by `MAX_ROUNDS_PER_DAY` and phase-close logic. Owner — `engine/clock.ts`. Sync — `startHour`/`endHour` are local clock hours in `[0,24)` with night wrapping (6–12, 12–17, 17–21, 21–6); `maxRounds` is a **round** budget, not hours, and must stay in lockstep with `maxRoundsForPhase` and the round-limit tests. [source-verified]

## provisional — `src/farmbench/catalog/provisional.ts:25-26`

Current: `/** Provisional. */`
Proposed: Purpose — tags an estimate with owner, tracking issue and source-register binding so no number is mistaken for calibrated truth. Owner — catalog provisional register. Sync — `constantId` must match a calibrated source-register constant; `unit`, `sourceId`, `limitation` are now first-class fields on `ProvisionalEstimate` (`:6-18`) and must be filled; never promote a provisional value by changing this helper. [source-verified]

## pollinationContribution — `src/farmbench/engine/bees.ts:356-358`

Current: `/** Returns pollination contribution score. */`
Proposed: Purpose — feeds apiary relevance/observation, not NAV. Owner — `engine/bees.ts`. Sync — dimensionless score = `healthPct × population`; `healthPct` is 0–100 and population is a count, so the product is not a physical unit; do not compare it with money or yield quantities. [source-verified]

## daysSince — `src/farmbench/engine/care.ts:547`

Current: `/** Days since. */`
Proposed: Purpose — backs `daysSinceFed`/`daysSinceWater`/`daysSinceBedding` (`:201-219`) used by care-limit guards. Owner — `engine/care.ts` against `SimClock`. Sync — crop-year coordinates `yearIndex`/`day` from `core/calendar.ts`; returns `null` when never recorded; a full-year boundary must not be double-counted. [source-verified]

## tonnesToKilograms — `src/farmbench/core/units.ts:122-124`

Current: `/** Converts metric tonnes to kilograms. */`
Proposed: Purpose — mass conversion for storage and settlement quantities. Owner — `core/units.ts` under the `CANONICAL_UNITS` mass vocabulary. Sync — exact factor 1000 kg/t; do not round; keep distinct from `kilogramsToShortTons` (`:118`, short ton = 2000 lb). [source-verified]

## Already enriched — do not rewrite

`parseRulesetId` now carries a full Purpose/Owner/Sync block (`run-config.ts:90-97`) — **the prior C-05 comment finding is resolved**; only its missing backlink remains (see [step-5-backlinks-intact.md](step-5-backlinks-intact.md)). [source-verified]
