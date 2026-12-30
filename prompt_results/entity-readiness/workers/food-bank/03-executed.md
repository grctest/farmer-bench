# Gate 3 — Executed

**Verdict: Pass with defect** (source-verified).

- `invokeTool` → `invokeToolCore` → `validateToolArgs` (`runner/tool-validation.ts`)
  → `normalizeToolArgKeys` → handler → dispatcher idempotency cache
  (`idempotencyKey`, `callIdFingerprints`).
- The handler mutates state synchronously on success (inventory, standing,
  reputation, `extendedSystems.foodBank`).
- No scheduler/Night action is required for the donation itself; the Night pass
  (`communityComplaintsNight`) resets intake capacity.
- Defect: a held-lot refusal returns `RESIDUE_HOLD_ACTIVE`, which is not
  registered, so the dispatcher converts it to `HARNESS_ERROR` (FB-H1).

See [02-conditions-and-assignment.md](02-conditions-and-assignment.md),
[06-no-cash-only-standing.md](06-no-cash-only-standing.md),
[07-safety-and-traceability.md](07-safety-and-traceability.md) and FB-H1.
