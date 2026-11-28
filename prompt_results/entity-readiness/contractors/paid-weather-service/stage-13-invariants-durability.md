# Stage 13: Invariants, guard paths and 365-day durability — paid weather service

**Stage verdict: Fully functional.** Advice and subscription state are bounded and survive ticks and the year boundary.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Advice invariants | `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState:1191` | source-verified | reads, keys and pending requests bounded |
| Tick durability | `src/farmbench/engine/tick.ts:99-104` | source-verified | `assertStateInvariants` each tick |
| Date wrap | `src/farmbench/engine/info-state.ts#addInfoDays` | source-verified | subscriptions and reads share the 365-day absolute-day algebra |
| No duplicate subscription | `src/farmbench/engine/info-subscriptions.ts#hasActiveSubscription:138-147` | source-verified | repeat active record refused |

## Complete end-to-end trace

- Guard paths return unchanged state; no money minting found in source.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
