# Verification - `counterparty.regulator`

- Seed `farmbench-audit-regulator-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: regulator key, standing view fields, one-hit-per-filing rule, buyer-pricing factor, persistence and once-keys.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
