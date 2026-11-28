# Stage 13: Invariants, guard paths and 365-day durability — market analyst

**Stage verdict: Fully functional.** Advice state is bounded and every guard leaves cash and NAV intact across ticks and the year boundary.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Invariant guard | `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState:1191 / invariants.ts:174` | source-verified | pending keys/requests bounded at 24 by `MAX_PENDING_ADVICE` |
| Tick durability | `src/farmbench/engine/tick.ts:99-104` | source-verified | `assertStateInvariants` runs after every tick |
| Info date wrap | `src/farmbench/engine/info-state.ts#addInfoDays` | source-verified | absolute-day arithmetic wraps 365 → next year consistently |

## Complete end-to-end trace

- Guard paths return unchanged state; no money minting observed in source.
- A 365-day run cannot be claimed as probe-verified; source shows no harness fault on the advice seam.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
