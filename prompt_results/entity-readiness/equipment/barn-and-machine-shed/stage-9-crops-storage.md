# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `place_livestock`, `lay_up_machine`, `sell_structure`, harvest/haul work orders | source-verified |
| Handler | `registry/housing.ts:326,332`; `registry/machinery-logistics.ts:1479` | source-verified |
| Engine mutation | `infrastructure-assets.ts#barnCapacityLossHead:675`; `machinery-system.ts` lay-up/return | source-verified |
| Livestock consequence | housing capacity gate (`registry/housing.ts`) | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 20-head loss changes ability to house herd | `infrastructure-assets.ts:675`; `registry/housing.ts:326,332` | source-verified | Effective | PASS |
| Unhoused livestock carries consequence | housing gate | source-verified | Effective | PASS |
| Stored machine drawn out to harvest/haul | `registry/machinery-logistics.ts:1479`; `scheduler/capacity.ts` | source-verified | Executed | PASS |
| Structure cannot be sold and used simultaneously | sale guard + invariant | source-verified | Settled | PASS |
| Stored machinery not counted twice | `assertStateInvariants` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
