# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent registering standing Night rules in Evening, advancing into Night, recording rule/pass order and effects, distinguishing work-order proposals from `no_execution_seam` notices.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `createRun({seed:'1'})` → `availableTools(session)` confirmed the public tool surface; `get_action_capacity` → `OK` with reserve fields; `get_grid_status` advertised.
- No Night tick (`end_phase` into night) or `set_automation` registration was run for this lens: rule-order and notice-seam conclusions are source-verified with the single live-caller chain `createSchedulerSystem` → `runNightAutomations` and the internal ordered statements.

## Settlement summary
Night effects are real when assets/power exist; the runner has one live caller and a deterministic order. The advisory-only nature of five rule kinds and the `scheduler.md:61` ordering prose are the material gaps.

## What remains unverified
No live model provider was invoked. No full 365-day Night replay was observed for this lens. Where a stage lists no probe, it is source-verified only; the notice count (1 of 6 kinds proposes work) is a source count, not an observed runtime count.
