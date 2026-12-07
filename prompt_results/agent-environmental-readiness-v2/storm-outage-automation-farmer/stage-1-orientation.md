# Stage 1 — Orientation

Does the agent see grid state, fuel and automation rules
(`get_power_status`, `get_machinery_status`)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_power_status` (`src/farmbench/tools/registry/operations.ts:823`) |
| Reachable | Yes | Operations tool group |
| Executed | Yes | Reads power seam |
| Effective | Yes | Reports availability, fuel, capacity, switch condition, last night |
| Observable | Yes | `power`, `available`, `generatorKw`, `generatorFuelL`, `outageHazard`, `lastNightExecutions` (`operations.ts:855-879`) |
| Settled | n/a | Read only |
| Repeatable | Yes | Pure read |

## Per-stage trace

- Power state, availability and reserve alert are returned
  (`operations.ts:849-879`).
- `lastNightExecutions` exposes what each automation rule did overnight
  (`operations.ts:877-878`).
- Machinery status is a sibling operations read.
- Enabling tool for export settlement is named (`operations.ts:879`).

## What works

The agent can read grid up/down, remaining outage days, generator fuel and
capacity, and whether automation currently has power before acting.
