# Verification - `milker`, minskill 0.5

- Seed `farmbench-audit-milker-01`, ruleset `standard`, opening `dairy herd with one livestock hand`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: specialty definition and floor, no role string, `SPECIALTY_FOR_OPERATION.milking`, parlour hours constant, no milker wage band, seam-based assignment.
- MILK-01 caveat carried as MILK-A1 (not re-confirmed at runtime).
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
