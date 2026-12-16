# Verification - `combine_harvest`

- Seed `farmbench-audit-combine-harvest-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: service id/label, pool 24, peak 30, base rate 3500 and 2.5x ceiling, cancellation 25%, standing factor, booking refusal, effect classification (field effect), settlement deferral and one-cost posting.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
