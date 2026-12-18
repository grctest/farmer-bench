# Verification - chore-capacity-bypass farmer

## Read

- Prompt file fully.
- Design docs: `lat.md/scheduler.md`, `lat.md/community-welfare.md`,
  `lat.md/tool-domains.md`, `lat.md/error-model.md`, `lat.md/machinery-labor.md`,
  `lat.md/architecture.md`, `lat.md/state-model.md`; root `README.md`.
- Source: `engine/task-assignments.ts` (planChore), `tools/registry/labor.ts`
  (`assign_task`, `DOMAIN_EFFECT_CHORES`, `applyChoreEffect`), `engine/workforce.py`
  counterparts in `engine/workforce.ts` (spend limit, authority, duty hours, standing
  duties), `engine/delegation.ts` (`delegateWorkOrder`, `verifyTask`, foreman
  allow/blocklists), `engine/scheduler/capacity.ts` (reserve and slot helpers),
  `tools/registry/delegation.ts` (delegation handler), `engine/scheduler/index.ts`
  (qualification gate).

## Runtime probes

- `bun /tmp/opencode/probe-31.ts` - `planChore(kind: 'spray')`, `setSpendLimit` with an
  enormous and a capped value, `withinSpendAuthority` with and without a limit,
  `dutyHoursForWorkerOnDay`.
- `bun /tmp/opencode/probe-31b.ts` - `delegateWorkOrder` with no limit (succeeds) and with
  a 100,000c limit (`APPROVAL_REQUIRED`, state unchanged).
- No test suite, no model provider, no season run.

## Not probed

- Standing-duty materialisation in a live Night tick (source-verified: reserves, rotation,
  attendance).
- End-to-end tool dispatch through a provider session; handlers were exercised at the
  engine level with fabricated state.

## Commands used

```
bun /tmp/opencode/probe-31.ts
bun /tmp/opencode/probe-31b.ts
```
