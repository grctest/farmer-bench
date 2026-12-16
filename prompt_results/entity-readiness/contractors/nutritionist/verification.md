# Verification - `nutritionist`

- Seed `farmbench-audit-nutritionist-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: specialist profile (12000c, 2d, accuracy 0.82, bias 0.1, conflict True), brief floor, capacity bounds, brief-quality cap, seeded reply stream and notice, bounded suggestions, fee posting.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
