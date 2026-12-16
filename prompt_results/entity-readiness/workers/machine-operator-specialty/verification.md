# Verification - `machine_operator`, minskill 0.6

- Seed `farmbench-audit-machineop-01`, ruleset `standard`, opening `tractor, planter and combine with two hired hands`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Checked: specialty definition and floor, operation map breadth, scheduler qualification, machine capability and cold/lay-up/fuel gate names, service/condition helpers, absence of a specialty wage band.
- Documentation drift: the American-spelling `labor-management.ts` citation does not resolve.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
