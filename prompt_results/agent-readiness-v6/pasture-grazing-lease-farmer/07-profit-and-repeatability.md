# Stage 7 - Profit and repeatability

Source-only: no fixed-seed 365-day run. Claims **source-verified**; economics are source arithmetic, not a measured run.

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | Housing/leases entries registered once. |
| Reachable | Pass | Livestock domain (opening herd) and leases domain. |
| Executed | Pass | Handlers mutate state; Night passes run (`advancePaddocksNight` from `updateLivestock`, `leaseRentNight` from the finance composer). |
| Effective | Partial | Rotation, rest, parasite load, stocking penalties and lease rent all move real state; rest inflation (PG-5) and the intake/density asymmetry (PG-1) weaken the edge. |
| Observable | Partial | `check_rotation`, `get_lease_status` and `get_herd_status` cover most; density and residual are post-hoc. |
| Settled | Pass | Rent posts to `rent`/`cash` with AP shortfall; heater posts utilities; mortality writes off value. |
| Repeatable | Pass | At least two rotation cycles per paddock are possible in a year (rest gate can be met in ~3 days); lease renewal day 185. |
| Economical | Not established | No run; rent (hundreds of dollars/acre/year) versus herd gain cannot be measured here. |

## Two-cycle arithmetic (source-derived)

- A grazing lease of 40 acres at the band floor is an annual rent split over day 1/215; the herd gain is capped by forage supply (45 kg/ha/day x stage factor x water/N factors).
- Paddock rest reaches 21 days after 3 rotation moves (7 days each) plus nightly days, so a 3-4 paddock rotation can cycle continuously - technically repeatable, but faster than the published 21-day biological rest.
- There is no public paddock removal, so a 64-paddock farm cannot recover a record slot (PG-6).

## Technical support vs economic viability

- Technical support: **partial**.
- Economic viability: **not established**; needs a fixed-seed run with documented herd, lease, and rotation policy.
