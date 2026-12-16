# Verification - `spray_hand`, minskill 0.6

- Seed `farmbench-audit-sprayhand-01`, ruleset `standard`, opening `one sprayer and a hired hand`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: spray_hand minSkill 0.6, operation mapping, both certification ids and scheduler gates, exam constants, PPE and filing ids, heat injury path, drift complaint path.
- Not found in this pass: an explicit rinsate/changeover gate.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
