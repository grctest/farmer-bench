# Verification - `stockperson`, minskill 0.5

- Seed `farmbench-audit-stockperson-01`, ruleset `standard`, opening `cow-calf herd with one livestock hand`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: specialty definition and floor, no role string, absence of `SPECIALTY_FOR_OPERATION` stockperson entry, care-task and task-kind mappings, duty statuses, night exposure, no separate band.
- STK-01 carried as historical; not re-confirmed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
