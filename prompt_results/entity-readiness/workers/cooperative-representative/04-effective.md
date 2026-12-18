# Gate roll-up — Effective (superseded index)

Refreshed from the prior packet. Authoritative detail: [02-relations-and-channel.md](02-relations-and-channel.md), [03-standing-and-buyer.md](03-standing-and-buyer.md), [09-duties-premium-default.md](09-duties-premium-default.md), [10-interactions.md](10-interactions.md).

**Result: Partial.** The intended economic variables do change: equity, calls, patronage, premium, standing, inventory, cash and NAV all move through persisted truth, and caller prices/premiums are ignored. Settlement shares the elevator's graded quote, shrink, drying and food-safety gates.

But three effects are incomplete: (1) the premium gate reads neighbour standing while buyer tools report different stores and a missed delivery never lowers it (COOP-H1, High); (2) a missed delivery is not a co-op default and carries no premium consequence (COOP-M4, Medium); (3) the channel's crop list/delivery slot (COOP-M6) and lien gate (COOP-M7) are not enforced on `deliver_to_coop`.

Evidence class: source-verified. Runtime not re-probed.
