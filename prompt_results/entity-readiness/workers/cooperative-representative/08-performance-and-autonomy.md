# Stage 8 — Performance, coaching and autonomy

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify the agent can see standing, equity, outstanding calls and a next enabling action; consistent delivery/paid calls improve standing and terms; the co-op's autonomy (accept, reject, call, penalise) is simulated; a defaulted member does not silently recover.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| See standing | `get_community`, `get_reputation` | phase `*` | neighbour row and book | - | - | - | `get_community` neighbour band; `buildObservation().coop` | - | source-verified |
| See equity | `get_coop_equity`, `get_coop_status` | phase `*` | derived | - | - | - | observation equity/value | NAV | source-verified |
| See calls | `get_upcoming_obligations`, observation cashFlow | - | payable wall includes `coop_capital_call` (`obligations-night.ts:52-58`) | - | - | - | `items[].overdue`, `coopDefaultExposure` | - | source-verified |
| Next enabling tool | observation coop block | phase `*` | `preferredTool`: `pay_coop_call` for due call (`observe.ts:6325-6342`) | - | - | - | `enablingTool`, `prerequisite` | - | source-verified |
| Standing improvement | `deliver_to_coop` | phase `M/A/E` | +2 per delivery (`deliveryWindowStandingDelta(0)`) | updates stores | - | persisted | echoed | - | source-verified |
| Terms response | `deliver_to_coop` | as above | premium unlocked at `friendly` (65) | price | - | - | `premiumEligible` | cash | source-verified |
| Co-op autonomy | none | `scheduleEngineCoopCapitalCall`, `settleDue...`, `writeDownCoopFailure`, `applyCoopCallDefault` | autonomous call, shift, failure write-down | yes | Night | yes | notices | ledger | source-verified |
| Missed delivery | Night | `applyDeliveryWindowMisses` | docks delivery standing + 8c/bu | yes | Night | `counterpartyStanding` | `DELIVERY_WINDOW_MISSED` | cash loss | source-verified |

## Findings

- The agent can see equity, delivered/patronized bushels, standing, patronage due and the payable wall.
- **Defects:** the "next enabling tool" for a scheduled call is wrong (`pay_coop_call` instead of `coop_capital_call`, COOP-H3); the standing the premium uses is not the one a missed delivery lowers (COOP-H1); and a departed/failed member can silently keep delivering and recover patronage (COOP-C2).
- Standing improvement works for the delivery store and the neighbour store, but only the neighbour store gates the premium and only the delivery store moves on a miss.
