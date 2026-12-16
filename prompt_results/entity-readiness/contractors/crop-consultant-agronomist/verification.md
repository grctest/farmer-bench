# Verification - `agronomist`

- Seed `farmbench-audit-agronomist-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: specialist profile (15000c, 3d, accuracy 0.86, bias 0.12, conflict True), brief floor, capacity bounds, brief-quality cap, seeded reply stream and notice, bounded suggestions, fee posting.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
