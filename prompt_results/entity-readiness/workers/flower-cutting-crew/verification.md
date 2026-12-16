# Verification - `flower_cutter` specialty / cut_flowers harvest

- Seed `farmbench-audit-flower-crew-01`, ruleset `standard`, opening `flower field with one hired hand`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: flower_cutter specialty and minSkill, per-acre hours, stem rate, posting key and dedupe, PPE gate, daily cap, pay accrual, harvest operation mapping and the absence of a cutter check.
- The prompt's stated Critical gap is confirmed in current source (FLC-A1).
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
