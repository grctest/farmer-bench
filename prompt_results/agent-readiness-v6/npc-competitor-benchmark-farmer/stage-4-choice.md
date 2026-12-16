# Stage 4 - Choice

Goal: the agent can route around contention with a documented enabling tool rather than being permanently blocked.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_elevator_matrix`, `rankHaulDestinations`, contractor market | committed-artifact |
| Reachable | pass | read-only plus booking tools | committed-artifact |
| Executed | pass | ranked destinations account for receiving capacity per destination | committed-artifact |
| Effective | pass | each ranked buyer owns a distinct receiving key with its own band, so a full receiver does not block all | committed-artifact |
| Observable / recoverable | pass | `nextAvailableWeek` on contractor exhaustion verified to absorb the requested crew-days | committed-artifact |
| Settled / durable | pass | alternative routing settles like the primary | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`, `#remainingReceivingBu`, `#receivingDestinationCapacities`; `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor`.

## Findings

None.
