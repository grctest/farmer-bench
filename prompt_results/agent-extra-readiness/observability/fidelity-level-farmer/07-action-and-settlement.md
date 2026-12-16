# Stage 7 - Action and settlement

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Fidelity transforms are applied only to the agent-visible view: the dispatcher projects read-only results (dispatcher-transcript.ts:63-98) and the provider applies the view at the prompt boundary; mutations still run against the canonical `FarmState` in `invokeToolCore`.
- The dispatcher's guard chain, validation and idempotency operate on canonical arguments, not the perturbed view (`lat.md/tools.md#Dispatcher sessions`).
- Settlement (ledger, inventory, NAV) is engine state; the noisy/delayed/missing transforms never enter a handler.
- A perturbed call is translated back for perturbation profiles (not fidelity), so the two mechanisms stay separate (`src/farmbench/runner/perturbation.ts#translatePerturbedCall`).

## What is broken or missing

- An agent acting under a noisy or missing view has the same authority as under full, which is the intent - but nothing warns it that a value it saw was perturbed before an irreversible action (the note is generic).
- Practice/human dashboards show the projected view; there is no "re-check under full" affordance.

## Fix

- For irreversible high-cost tools, have the dispatcher include a "view was perturbed" advisory in the result metadata, and expose the raw value only through the documented dry-run preview (which runs on canonical state).
