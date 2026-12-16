# Verification - `logistics` role

- Seed `farmbench-audit-logistics-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: logistics band, role list, HAUL_MIN_SKILL, 150-mile exemption, payload/GVW/frost-axle gate, 56 lb/bu constant, per-diem absence.
- LOG-01 (56 lb/bu) is re-confirmed from current source as LOG-A1.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
