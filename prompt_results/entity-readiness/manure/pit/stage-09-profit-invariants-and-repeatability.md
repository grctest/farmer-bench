# Stage 09 — Profit, invariants and repeatability

**Stage verdict:** Technical support present; economics not established (**source-verified** structure, **not re-probed** runtime).

| Claim | Source | Evidence |
| --- | --- | --- |
| Facility cost state-derived | `manureFacilityRegistrationCostCents:316-328` | source-verified |
| Overflow fine / haul / compliance fees post to ledger | `manure-storage.ts:525`, `manure-management.ts` | source-verified |
| NAV includes facility basis with condition decay | `scoring-nav-helpers.ts#manureFacilityNavValueCents:58`; `finance/household-night.ts:40-52` | source-verified |
| Second-season mass balance / due-date persistence | inferred from `extendedSystems.manureStorage`; not probed | not re-probed |
| Fixed-seed 365-day terminal state / profitability | no authorized probe | **Not verifiable** |

**Trace:** register → Night fill/fine → haul/apply → ledger → NAV → year boundary. No profitability figure is claimed from a scripted reference or one seed.

**Findings:** [M-04](../findings-and-fixes.md), [M-05](../findings-and-fixes.md).
