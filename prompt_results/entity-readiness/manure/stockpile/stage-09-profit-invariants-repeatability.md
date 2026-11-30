# Stage 09 — Profit, invariants and repeatability

**Stage verdict:** Technical support present; economics not established (**source-verified** structure, **not re-probed**).

| Claim | Source | Evidence |
| --- | --- | --- |
| Registration cost / overflow fine / fees posted to ledger | `manure-storage.ts:316-328,525`; `manure-management.ts` | source-verified |
| NAV includes facility basis with condition decay | `scoring-nav-helpers.ts:58`; `finance/household-night.ts:40-52` | source-verified |
| Cheapest capacity band is a published rate | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile:314` | source-verified |
| Second-season mass balance / due dates persisted | inferred from state; not probed | not re-probed |
| Fixed-seed 365-day terminal state / profitability | no authorized probe | **Not verifiable** |

**Trace:** register → Night fill/fine → haul/apply → ledger → NAV → year boundary. No profitability claim from a scripted reference or one seed.

**Findings:** [M-04](../findings-and-fixes.md), [M-05](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-05/M-06 hardcoded caps and stale table premise**. Current authority/authorities: `scoring.ts#computeNav`, `no fixed-seed facility margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
