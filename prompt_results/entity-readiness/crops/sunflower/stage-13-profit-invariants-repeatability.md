# Stage 13 - Profit, invariants and repeatability (sunflower)

**Stage question:** Does a fixed-seed 365-day sunflower year reconcile from inputs through a graded pound sale to NAV, does a second season stay durable (two-year rotation, shared Sclerotinia, stubble), do guard paths fail safely, and is the hive boost worth its cost?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (single season whole-field; second season unsafe on the zoned path) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial (duplicate zoned lot id) | source-verified |
| Repeatable & economical | **Not established** (no fixed-seed run; economic result unproven) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Inputs priced: seed, N, P/K, lime, protection, fuel, drying, freight, insurance, hive, custom work | `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/finance*`, `src/farmbench/engine/insurance.ts`, `src/farmbench/engine/apiary-booking-fee.ts` | source-verified | present |
| Sale to cash + receivables | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | live |
| NAV includes crop/inventory | `src/farmbench/engine/state/nav.ts`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | live |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | live |
| Two-year interval | `src/farmbench/engine/crop-quality.ts:1648` | source-verified | present |
| Rotation memory bounded to four seasons | `src/farmbench/engine/crop-quality.ts:640-660` (`recent = history.slice(-4)`) | source-verified | bounded |
| Second-season zoned lot id repeats | `src/farmbench/engine/crop-zones.ts:1126` (id has no year) | source-verified | unsafe |
| Hive boost cap +7.5% | `src/farmbench/engine/bees.ts:690-722` | source-verified | present |
| Hive cost input | `src/farmbench/engine/apiary-booking-fee.ts`; apiary contracts | source-verified | present |

## End-to-end trace

Season 1: inputs -> plant -> grow -> harvest -> store -> sell -> ledger/NAV. Season 2: the same zone with the same crop reuses `L-<field>-<zone>-<crop>` -> inventory uniqueness invariant -> possible crash/failure instead of a clean second cycle.

## Source-verified specifics

- Rotation memory is bounded (four seasons), so the two-year interval and host-group pressure are read from a bounded history and are durable across a normal rotation.
- The hive boost is capped at +7.5% yield; at $550/ac gross that is at most ~$41/ac of extra revenue, so whether a hive contract pays depends on the hive fee (an economic question this source-only audit cannot settle).
- Technical support and economic viability are separate: the loop being wired does not establish profitability.

## Gaps

- SUF-02: a second sunflower season on the same zone collides on the lot id.
- Economic result not established: no fixed-seed run was performed; the seed-cost authorities disagree (SUF-06) and the hive economics are unresolved.
- Guard paths: late planting, untrafficable field and broken combine are priced/rejected safely; a damp self-heating bin is handled by the oilseed Night gate, but no run proves it.
