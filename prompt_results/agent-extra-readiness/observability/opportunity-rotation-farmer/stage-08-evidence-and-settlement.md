# Stage 8 - Evidence and settlement

## Contract

Does a fixed-seed 365-day year produce observable evidence that opportunities
rotate, or is the mechanic cosmetic?

## What works (source-verified)

- The lever catalog is closed and fully enumerated (63 levers,
  `profit-opportunities.ts:22-737`), each with a relevance case enforced at
  module load (`assertOpportunityRelevanceCoverage`, 1009-1028 - it throws on
  missing or stale ids).
- Availability and relevance are deterministic state functions
  (`profit-opportunities.ts:502-960`), so the same state always yields the same
  slice - replayable in principle.
- The full list is inspectable through `get_profit_levers`
  (`tools/registry/profit-levers.ts:34`), so an agent can compare the observed
  eight against the full set.

## What is broken or missing

- No test exercises rotation: content search over `tests/` for
  `selectObservedOpportunities`, `MAX_OBSERVED_OPPORTUNITIES` or a pivot-season
  domain activation finds no assertion that a newly active domain enters the
  slice. The coverage assertion is loaded as a side effect, not exercised with
  a rotating state.
- A fixed-seed 365-day run was **not re-probed** (batch rules), so there is no
  runtime receipt that rotation actually happens; the source trace is the only
  evidence, and it shows rotation is possible but not guaranteed.

## Evidence

| Claim | Source |
| --- | --- |
| Full relevance coverage enforced | `profit-opportunities.ts:1009-1028` |
| Deterministic state functions | `profit-opportunities.ts:502-960` |
| Full-list inspection | `profit-levers.ts:34` |
| No rotation test | content search over `tests/` |

Runtime evidence: **not re-probed**; see `verification.md`.
