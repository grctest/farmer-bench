# Stage 2 - Offer enumeration: can the agent enumerate and repeat ancillary offers under a fixed seed?

## Design intent

The agent should be able to discover ancillary work and invoke it repeatedly, with the caps - not hidden state - limiting it.

## What the code does

- Wage-only work needs no offer: `record_ancillary_income` accepts `offFarmHours` + `wageCentsPerHour` (`src/farmbench/tools/registry/finance.ts:2648-2652`).
- Posted custom-work offers are read from `programsState.applications` entries shaped `custom_offer:<key>:<rate>:<units>:<licence>` (`finance.ts:2664-2672`;
  the same seam is parsed by `src/farmbench/engine/custom-job-market.ts:242-272`).
- The neighbour-authored market is reachable via `quote_custom_job` / `accept_custom_job` (`custom-job-market.ts:217-270`; tools in
  `src/farmbench/tools/registry/market-channels.ts:1405-1414`).
- `record_ancillary_income` is registered without an availability predicate or prerequisite (`finance.ts:2633-2641`), phase `M/A/E`.
- Repetition: custom settlement is once per machine-harvest evidence id per day, then `ALREADY_SETTLED` (`finance.ts:2794-2830`); wage-only has no evidence marker
  (F6 in the owner-hours report) and repeats bounded by caps.

## What works

Offers are enumerable and repeatable through the public surface under a fixed seed, and the offer contents are state-derived, never caller-supplied
(`finance.ts:2716-2724` rejects caller rates/units).

## What is broken or missing

- Enumeration is spread across two different sources (posted offers on the programs seam vs the custom-job market) and neither read tool lists the other's
  offers with cap headroom attached.
- The repeated-call bound for wage-only is the phase/season cap only, not an idempotency marker (see the owner-hours report F6).

## How to fix

Add one read tool (or extend `quote_custom_job`) that lists all ancillary offers with `expectedGrossCents`, derived owner hours and remaining cap, so an agent can plan repeats instead of discovering truncation from results.

## Runtime status

Not re-probed.
