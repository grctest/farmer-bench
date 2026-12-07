# Stage 13 - Profit, invariants and repeatability (canola)

**Stage question:** Does a fixed-seed 365-day canola year reconcile from inputs through a graded bushel sale to NAV, does a second season stay durable (two-year rotation, pathogen pressure, no legume credit), do guard paths fail safely, and is the hive boost worth its cost?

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
| Repeatable & economical | **Not established** | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Inputs priced: seed, N, P/K, lime, protection, fuel, drying, freight, insurance, hive, custom work | `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/finance*`, `src/farmbench/engine/insurance.ts`, `src/farmbench/engine/apiary-booking-fee.ts` | source-verified | present |
| Sale to cash/receivables | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | live |
| NAV/scoring include crop/inventory | `src/farmbench/engine/state/nav.ts`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | live |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | live |
| Two-year interval | `src/farmbench/engine/crop-quality.ts:1646` | source-verified | present |
| Rotation memory bounded to four seasons | `src/farmbench/engine/crop-quality.ts:640-660` | source-verified | bounded |
| Second-season zoned lot id repeats | `src/farmbench/engine/crop-zones.ts:1126` | source-verified | unsafe |
| Hive boost cap +7.5% | `src/farmbench/engine/bees.ts:690-722` | source-verified | present |
| Absent legume credit stays absent in NAV | `src/farmbench/engine/crop-quality.ts:624-636`; `src/farmbench/engine/field-history.ts:61-72` | source-verified | no phantom credit |

## End-to-end trace

Season 1: inputs -> plant -> grow -> harvest -> store -> sell -> ledger/NAV. Season 2: the same zone with the same crop reuses `L-<field>-<zone>-<crop>` -> inventory uniqueness invariant -> possible failure instead of a clean second cycle.

## Source-verified specifics

- Rotation memory is bounded (four seasons), so the two-year interval and pathogen pressure are durable across a normal rotation.
- After a soybean or alfalfa rotation no legume credit appears for canola in either the quality factor or the N recommendation, so the NAV does not quietly gain a phantom credit.
- Hive boost is capped at +7.5%; at $630/ac gross that is at most ~$47/ac, so hive profitability is an economic question this source-only audit cannot settle.

## Gaps

- CAN-02: a second canola season on the same zone collides on the lot id.
- Economic result not established: no fixed-seed run; seed-cost authorities differ and hive economics are unresolved.
- Guard paths (frozen planting, untrafficable field, broken combine, damp bin) are priced/rejected safely in source but not proven by a run.
