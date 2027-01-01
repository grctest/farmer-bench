# Stage 01 — Instruction scoring

## Promise

`scoreDelegationInstruction` grades specificity through the shared task-instruction scorer, so a vague order earns no credit.

## Observed

`src/farmbench/runner/delegation.ts#scoreDelegationInstruction` delegates to `scoreTaskInstruction` from `src/farmbench/engine/task-assignments.ts` with `{targetId:'delegated-work', kind:'water_round'}` and returns `.quality`.

Probe (`bun /tmp/fbprobes/delegation.ts`):
```
instruction vague specific
```
for `'do it'` and `'Create a tillage order on F-001'` respectively.

## Verdict

**Works.** The shared scorer is live in this function and distinguishes specificity.

## Fix

None.
