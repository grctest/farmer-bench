# Stage 11 — Profit, invariants and repeatability

**Result: Not verifiable (economics); invariants source-verified.**

Evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so nothing here is runtime-probed.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Registration cost | 100,000c | `infrastructure-service.ts:93` | source-verified |
| Repair cost | 15,000c (15% of registration) | `registry/infrastructure.ts:176` | source-verified |
| Theft benefit | `theftExposureFactor` up to 2x multiplier, fence uplift 0.35 | `farm-security.ts:76-95` | source-verified |
| Pasture access | Failed fence blocks pasture assignment | `housing.ts:515-522` | source-verified |
| Invariants | `assertInfrastructureState` validates bounds/ids/dates; called by `assertStateInvariants` | `infrastructure-assets.ts:2949`; `state/invariants.ts:200` | source-verified |
| Persistence across year | `registeredYearIndex`/`lastInspectedYearIndex`/`failedYearIndex` persisted | `infrastructure-assets.ts:188-194` | source-verified |
| Second-year repeatability | Due-day math uses the year index; no runtime run performed | `infrastructure-service.ts:103-115` | not re-probed |
| 365-day terminal state | Not run | n/a | not re-probed |

## Trace

Source-derived reconciliation for one fence-year:

- **Costs:** 100,000c to register, 15,000c per cash repair (or machine/labour/fuel for a construct order plus no cash repair).
- **Benefits:** avoided theft loss (bounded by the 2x exposure cap and actual theft severity) and continued pasture assignment. There is no crop, housing, storage, power or yield benefit for a fence, because the only live service reads are theft exposure and pasture access (stage 6).
- **Net:** cannot be established from source alone; it depends on theft frequency and severity, which require a dispatcher run.

## Caveats

- The 365-day run can reach terminal state **only if** the capacity invariant is not tripped (F-01) and no unhandled invariant throw occurs. Not re-probed.
- A second year's repeatability (condition/due/failure persistence) is structurally supported by persisted stamps but was not exercised.

Technical support: partially functional. Economic viability: not verifiable.
