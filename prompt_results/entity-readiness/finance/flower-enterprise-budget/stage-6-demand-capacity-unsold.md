# Stage 6 - Demand capacity and unsold bunches

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Demand band | `FLORIST_DEMAND_MIN_BUNCHES = 120`, `MAX = 480` | `engine/flower-enterprise.ts:28-29` | source-verified |
| Cap derivation | seeded `uniform(seed, 'marketing', year, 'florist-demand:<crop>')` | `flower-enterprise.ts:142-149`, `:219-234` | source-verified |
| Headroom | cap minus settled bunches for the year | `flower-enterprise.ts:236-257` | source-verified |
| Cap enforcement | `settleFloristDemand` refuses `CAPACITY_EXCEEDED` | `flower-enterprise.ts:297-299` | source-verified |
| Settlement tool | `settle_florist_demand`; ignores caller headroom/capacity/price | `tools/registry/diversification.ts:599-640` | source-verified |
| Observation | headroom appears in the budget and observation | `flower-enterprise.ts:630-648`, `:685-696` | source-verified |
| Other flower outlets | generic channel checks cooler/grade, **not** headroom | `tools/registry/market-channels.ts:699-715` | source-verified |
| Specialty florist outlet | checks programme/unit/grade, **not** headroom | `tools/registry/markets-specialty.ts:1083-1139` | source-verified |
| Once key | one settlement per crop/day | `flower-enterprise.ts:285-289` | source-verified |
| Unsold handling | florist path culls remainder; disposal charges 25c/bunch | `flower-enterprise.ts:371-402`, `:470-535` | source-verified |

## Trace

The cap is deterministic from the run seed and year, is disclosed before cutting (headroom in observation), cannot be raised by caller args, and blocks over-capacity settlement with a specific code and an enabling tool. However, it is enforced only in `settle_florist_demand`. A flower lot can also leave through the generic market channel and the specialty florist programme, neither of which consults `flowerDemandHeadroom`, so a buyer/agent can realize more bunches than the seeded demand. Unsold bunches do incur cooler/cull cost on the florist path, but the partial-sale cull is destructive.

## Verdict

**Partially functional.** One correct demand gate exists; it is not enforced at every flower outlet (finding FBE-03).
