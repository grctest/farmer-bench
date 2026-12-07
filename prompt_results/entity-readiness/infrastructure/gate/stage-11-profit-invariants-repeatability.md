# Stage 11 — Profit, invariants and repeatability

**Result: Not verifiable (economics); invariants source-verified.**

Evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; nothing here is runtime-probed.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Registration cost | 100,000c | `infrastructure-service.ts:93` | source-verified |
| Repair cost | 15,000c (15%) | `registry/infrastructure.ts:176` | source-verified |
| Theft benefit | exposure multiplier, gate uplift 0.2, cap 2x | `farm-security.ts:76-95` | source-verified |
| Pasture access | failed gate blocks pasture assignment | `housing.ts:515-522` | source-verified |
| Invariants | `assertInfrastructureState` via `assertStateInvariants` | `infrastructure-assets.ts:2949`; `state/invariants.ts:200` | source-verified |
| Year persistence | registration/inspection/failure year stamps persisted | `infrastructure-assets.ts:188-194` | source-verified |
| Second year | year-index due math; not run | `infrastructure-service.ts:103-115` | not re-probed |
| 365-day terminal state | not run | n/a | not re-probed |

## Trace

Source-derived one-gate-year reconciliation:

- **Costs:** 100,000c registration; 15,000c per cash repair (or machine/labour/fuel for a construct order plus no cash repair).
- **Benefits:** reduced theft loss (bounded by the 2x exposure cap) and continued pasture assignment. There is no crop, housing, storage, power or yield benefit for a gate: the only live service reads are theft exposure and pasture access (stage 6).
- **Net:** not establishable from source; depends on theft frequency/severity, which needs a run.

## Caveats

- A 365-day run reaches terminal state only if the capacity invariant is not tripped (F-01) and no unhandled invariant throws. Not re-probed.
- Second-year repeatability is structurally supported by persisted stamps but not exercised.

Technical support: partially functional. Economic viability: not verifiable.
