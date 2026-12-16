# Stage 3 - Prompt assembly

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/providers/prompt.ts#buildDayPrompt` renders the full observation first
  (`render(observationForPrompt)`) and only then trims (prompt.ts:690-701).
- The rendered text includes the severity-ranked alerts
  (`selectPromptAlerts`, prompt.ts:282-320), the deadlines array, and the
  `Available tools:` line built by `visibleToolNames` (prompt.ts:644-647).
- The template also carries the load-bearing protocol lines (work orders need
  `machine_id` and `operator`, reflection blocks `end_phase`, reads consume
  rounds, Night is non-interactive - `lat.md/providers.md#Prompt module`), and
  `PROMPT_TEMPLATE_HASH` pins identity.
- The memory payload and (optionally) opportunities are preserved through the floor cut
  (`preserved` argument, prompt.ts:378-386, 874-884).

## What is broken or missing

- Assembly is a single big template string; there is no structural priority beyond the trim list, so what is "decision-critical" is defined only by the later steps.
- The deadlines block is rendered as-is (unbounded) and only the alerts get a floor; a long deadline list competes with everything else.

## Fix

- Render alerts and deadlines from a shared ranked structure (severity, daysUntil) so both are protected symmetrically.
