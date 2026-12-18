# Gate roll-up — Observable and recoverable (superseded index)

Refreshed from the prior packet. Authoritative detail: [03-standing-and-buyer.md](03-standing-and-buyer.md), [08-performance-and-autonomy.md](08-performance-and-autonomy.md), [09-duties-premium-default.md](09-duties-premium-default.md).

**Result: Partial.** `get_community`, `get_reputation`, `get_coop_equity`, `get_market_standing`, `get_upcoming_obligations` and `buildObservation`'s coop block disclose standing, equity, haircut value, calls, cash patronage, cooldown and a next `enablingTool`. Rejections are specific and non-destructive, with enabling tools such as `join_coop`, `schedule_delivery`, `manage_storage action:dry_batch`, `record_chain_audit`, `pay_coop_call`, `borrow_operating_line`.

Caveat: the standing disclosed by `get_reputation('coop_contract')` and by the observation `coop.standing` is not the neighbour standing that actually pays the premium (COOP-H1, High), so the coaching signal can mislead. Paying a defaulted call restores equity but not standing (COOP-N3, Low).

Evidence class: source-verified. Runtime not re-probed.
