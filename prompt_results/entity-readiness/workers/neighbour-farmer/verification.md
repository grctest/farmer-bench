# Verification - `neighbour-hansen`, npc `npc-hansen`

- Seed `farmbench-audit-neighbour-hansen-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: neighbour catalog row, distinct npc-hansen, standing constants and multipliers, trade eligibility, complaint path, bounded records and invariants.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
