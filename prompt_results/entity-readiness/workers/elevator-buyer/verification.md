# Verification - `counterparty.elevator`, `elevator-staff`, `spot_elevator`

- Seed `farmbench-audit-elevator-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: both reputation keys, `spot_elevator` row and its buyer contact, grade discounts, shrink, slot/queue capacity, settlement and observation.
- Resolved premise: named buyer contact now exists.
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
