# Stage 8 — Evidence and settlement

**Question:** does information gathered through a visible info tool change a decision, not just post a notice?

## What works

- `scout_field_visit` persists scouting history that reaches a spray gate and settled efficacy (`src/farmbench/tools/registry/field-work-resistance.ts`; `src/farmbench/engine/crop-operations.ts`), and `get_info_network` returns a network snapshot. Scouting is not notice-only. **[source-verified]**

## What is broken / missing

- No fixed-seed visibility probe was executed (bun unavailable, no provider authorization); stale earlier probe artifacts were removed rather than reused. Verdict: discovery/gating consistent in source, with three naming/visibility gaps. **[source-verified]**

## How to fix

- Commit a fixed-seed probe that, at each phase, compares the `Available tools:` line and native schemas against `availableTools(session)`, invokes both info tools and asserts `ok` envelopes plus a downstream decision delta.
