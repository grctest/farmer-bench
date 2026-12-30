# Gate 1 — Exposed

**Verdict: Pass** (source-verified; runtime not re-probed).

- `donate`, `get_community`, `get_reputation` and `trade_with_neighbour` each
  have exactly one registry entry in `communityToolEntries`
  (`src/farmbench/tools/registry/community.ts`, orders 83/84/85/87).
- Domains/phases are correct: `donate` and `trade_with_neighbour` are `M/A/E`;
  the reads are `*`.
- Provider visibility comes from `providerVisibleTools` (no placeholder, no
  `agentSafe: false`).
- Schema parity is **partial**: `neighbour_id`, `lot_id`, `quantity`,
  `amount_cents`, `actingAs` are admitted and normalised, but `donate` ignores
  the admitted `product_id` alias (FB-M1). `REQUIRED_TOOL_ARGS.donate` requires
  one of `neighbourId`/`neighbour_id`/`recipient`.
- No duplicate or shadow registration; `communityElevatorSlotEntry()` returns
  the foundation entry rather than a clone.

See [01-identity-and-reachability.md](01-identity-and-reachability.md),
[05-assignment-and-delegation.md](05-assignment-and-delegation.md) and FB-M1.
