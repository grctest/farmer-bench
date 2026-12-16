# Verification - `neighbour-foodbank`

- Seed `farmbench-audit-foodbank-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: neighbour row, donation kind gate, 1,000-unit cap, phase gate, transfer id, invariant cap, NAV neutrality, cash-gift account split.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
