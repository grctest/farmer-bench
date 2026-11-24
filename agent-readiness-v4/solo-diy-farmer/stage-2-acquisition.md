# Stage 2 — Acquisition (v4)

## Intended behavior

`prompts/04-solo-diy-farmer.md` §3.2 requires `order_input`, `buy_machine`/`lease_machine`, and a clear boundary on `hire_contractor` for a "does everything themselves" farmer, with availability predicates that do not require employed workers.

## Current state

**Works.** `src/farmbench/tools/registry/inputs.ts` posts real purchase orders; machine purchase/lease tools are registered and available to owner-only farms. Standalone availability predicates in the registry do not require `state.labour?.workers.some(worker => worker.employed)` for the tools a solo operator needs (S1/S8 era fixes). `runConfig.allowExternalLabor` gates `hire_worker` (`src/farmbench/tools/registry/labor.ts`), `hire_contractor` (`src/farmbench/tools/registry.ts`), and delegation tools (`src/farmbench/tools/registry/delegation.ts`), and the flag is published in observation (S13 fixed). The scripted driver dries, retries and hauls its grain (`src/farmbench/runner/scripted.ts`), so a no-hire run reaches crop cash (S10 fixed).

**Broken/missing.** NEW-4 (Low, still-open): with `allowExternalLabor = false`, calling a gated hire tool returns the generic `PHASE_NOT_ALLOWED` — `EXTERNAL_LABOR_DISABLED` is still absent from `src/farmbench/tools/tool-codes.ts` and no strategy-specific branch exists in `src/farmbench/runner/dispatcher.ts#invokeToolCore`. The boundary is enforced by tool hiding, but the error is not self-explaining.

## Fix

Add `EXTERNAL_LABOR_DISABLED` to `src/farmbench/tools/tool-codes.ts` and return it from `invokeToolCore` when the flag is off and the tool is one of the four gated hire/delegate tools.

## Verdict

Acquisition works without hired hands; the external-labor boundary needs a clearer result code.
