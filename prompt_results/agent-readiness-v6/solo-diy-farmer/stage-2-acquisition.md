# Stage 2 - Acquisition

Question: can the solo owner order inputs, buy or lease machinery, decide whether contractor work violates the persona, and verify delivery, condition, fuel, cash and installation/operating hours alone?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Order input | `order_input` | catalog price, next-morning delivery | `src/farmbench/tools/registry/inputs.ts:158-260` |
| Buy machine | `buy_machine` | machinery registry | `src/farmbench/tools/registry/machinery.ts` |
| Lease machine | `lease_machine` | machinery/leases registry | `src/farmbench/tools/registry/machinery.ts` |
| Contractor boundary | `hire_contractor` / `get_contractor_market` | contractor capacity | `src/farmbench/tools/registry/machinery.ts`; `engine/contractor-capacity.ts` |
| External labor gate | `externalLaborAllowed` | run config | `src/farmbench/engine/labour-management.ts:162-165` |
| Machine serviceability | capacity | condition, outOfService, laid up, delivered | `scheduler/capacity.ts:391-398` |
| Crew hint | observation | solo viable | `src/farmbench/engine/labour-management.ts:159-170` |

## What works

- Inputs are catalog-priced and delivered on the next morning tick, so the solo owner can plan purchases around their own phase order.
- Machine capacity is state-derived: only serviceable, delivered, non-grounded machines count as slots (`capacity.ts:391-404`), so buying a machine genuinely expands solo capacity.
- The crew hint states that hiring is optional and external labor may be disabled by run config, which frames contractor work as a boundary rather than a requirement.
- Starter cash, machine condition and fuel are all persisted state the capacity readout consumes.

## What is broken or missing

- **Contractor work is capacity without owner hours.** Whether hiring a contractor violates this persona is a policy call, not a code gate; the tools remain available (externalLaborAllowed gates hired labour, not contractors). The audit treats it as out of scope but notes the boundary is not enforced by the engine.
- **Machine installation/operating hours were not traced**: `buy_machine` lead times and owner setup time are in the machinery seams, not verified here.
- `buy_machine`/`lease_machine` handlers were verified as registered, not traced.

## Verdict for this stage

Partially verified: purchases are real state and expand capacity, but the contractor boundary and installation hours are policy/untraced.

## Fixes

- Add a persona-level run option that disables contractor hiring (or document the boundary), and publish machine lead time/owner hours in the purchase result.

## Regression scenarios

- Positive: buying a serviceable tractor raises machine slots for the next phase.
- Negative: an undelivered or laid-up machine contributes no capacity and no cash is double-charged.
