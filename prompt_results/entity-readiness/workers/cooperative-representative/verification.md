# Verification - `neighbour-coop`, `coop_contract` channel

- Seed `farmbench-audit-coop-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: co-op neighbour row, distinct NPC, reputation keys, membership/patronage/capital-call constants, equity valuation, Night settlement, NAV invariant, departure penalties.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
