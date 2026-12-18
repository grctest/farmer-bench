# Gate roll-up — Reachable (superseded index)

Refreshed from the prior packet. Authoritative detail: [01-identity-and-reachability.md](01-identity-and-reachability.md), [04-capital-calls-and-capacity.md](04-capital-calls-and-capacity.md), [05-assignment-and-delegation.md](05-assignment-and-delegation.md).

**Result: Pass.** `neighbour-coop` (kind `coop`, 4.2 km north, standing 50) is loaded once by `loadCommunityCatalog` and resolved uniquely by `findNeighbour`; `get_community` exposes it. `npc-prairie` is a separate competitor-arena farm. No co-op tool carries an `available`/`prerequisite` predicate that hides it; membership is a handler-level precondition with `enablingTool: 'join_coop'`. Calls require an existing scheduled item (`schedule_coop_capital_call` or the day-30 engine producer). Cash/inventory/capacity gates are reachable and specific.

Caveat: `deliver_to_coop` does not require the same-day booking its description advertises (COOP-M1, Medium), and capacity is published twice (COOP-M3, Medium).

Evidence class: source-verified. Runtime not re-probed.
