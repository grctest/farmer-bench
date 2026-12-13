# Stage 4 - Standing effects

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `get_reputation` (`src/farmbench/tools/registry/community.ts:417`), `get_community` (`community.ts:486`) |
| Reputation engine | `adjustReputation` (`src/farmbench/engine/reputation.ts`), `getReputationScore`, `reputationPriceMultiplier`, `reputationTermsMultiplier` |
| Contractor writes | booking/settlement standing changes (e.g. -3 on expired/missed bookings, `coop-system.ts:1010-1080`), `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts:499-...`) |
| Cancellation | `cancel_contractor_booking` forfeits 25% (`registry/machinery.ts:2014-2030`) |
| `manage_harvest action=crew` | posts a fixed cost and record only; no reputation write (`harvest-logistics.ts:117-204`) |

## Advertised feedback with no live caller

- Cart starvation alerts do not feed reputation, buyer standing, or contractor
  standing: no caller ties `harvestLogistics.carts` to `adjustReputation`.
- `manage_harvest action=crew` has no standing effect at all - only the
  contractor market path does. An agent that only uses `manage_harvest` sees no
  reputation change from late or unused crew bookings.

## What is live

- Contractor bookings change contractor reputation and thus future capacity
  priority (`bookContractor` reads `contractorScore`,
  `contractor-capacity.ts:390-430`; `reputationAdjustedContractorCapacityPct`
  `:499`).
- Cancellation posts the penalty and the standing consequence through
  `cancel_contractor_booking`.

## Stage verdict

**Partially functional.** Standing feedback is live for the contractor market
but absent for the harvest-logistics crew/cart records.
