# Night gates

**Verdict: PARTIAL.** Mutation rejection at Night works; documented dry-run previews at Night do not.

### Intent (docs)

`lat.md/simulation.md#Phase clock`: "`invokeToolCore` enforces this at the tool boundary too: a resumed or forced night session rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable." Prompt §3.2 repeats: "read-only reads, dry-run previews and phase-advance tools still callable." `lat.md/tool-domains.md#Dry run`: `invokeDryRun` runs a preview "without touching farm state."

### Reality (source)

- `src/farmbench/runner/dispatcher.ts:913-934` — Night gate: when `phase !== 'reflection'`, `!isInteractivePhase(clockPhase)`, tool not read-only, name not `get_`/`end_phase`/`end_day` → `PHASE_NOT_ALLOWED` with reason `'night is non-interactive; commit actions before end_phase'`. **No `dry_run` exemption.**
- `src/farmbench/runner/dispatcher.ts:881-896` — `dry_run:true` on a tool that does not accept it → `VALIDATION_ERROR` (`path:'/dry_run'`), with `readOnly` rejection-round exemption.
- `src/farmbench/tools/registry.ts:187-198` — `DRY_RUN_DOMAINS = {machinery, labor, markets, finance}`; `toolAcceptsDryRun` gates the flag. `src/farmbench/tools/dry-run.ts#invokeDryRun:27-57` clones state via `structuredClone` and returns a `dryRun` preview; `withDryRun:60-68` only wraps tools in those domains.
- `src/farmbench/runner/dispatcher.ts:409-424` — reflection filter (separate from Night) admits `memory`, `end_day`, `reflect`, and `readOnly`/`get_` tools, but explicitly excludes `get_observation`.
- `src/farmbench/engine/clock.ts:42-48` — `night` has `maxRounds:0`, `interactive:false`.

### Observed (seed 1, probe3 / probe3b)

Forced Night session via three engine `endPhase` calls → clock `{yearIndex:0, day:1, phase:'night', ticks:3}` (opening hash `e2187602…`).

| Call | code | status | data / note |
|---|---|---|---|
| `update_memory {section:'plans',value:'night-write'}` | `PHASE_NOT_ALLOWED` | rejected | reason `night is non-interactive; commit actions before end_phase` |
| `get_observation` | `OK` | ok | read allowed at Night |
| `end_phase` | `OK` | ok | clock → `{day:2, phase:'morning', ticks:4}` |
| `update_memory {dry_run:true}` | `VALIDATION_ERROR` | rejected | `/dry_run` "dry_run is not supported for this tool" |
| `roll_forward_contract {dry_run:true}` | `PHASE_NOT_ALLOWED` | rejected | Night gate fires before `invokeDryRun` |
| `cancel_forward_contract {dry_run:true}` | `PHASE_NOT_ALLOWED` | rejected | same |
| `claim_force_majeure {dry_run:true}` | `PHASE_NOT_ALLOWED` | rejected | same |

The last three are the mutating, dry-run-capable (`finance`/`markets`) tools with `phase:'*'` available at Night; all are rejected. A probe that left the session in Night only until after `end_phase` initially produced an `UNKNOWN_CONTRACT` preview at day 2 — re-run in a fresh Night session each time returns `PHASE_NOT_ALLOWED`, confirming the gate. Reflection reads: `get_observation` → `PHASE_NOT_ALLOWED`, `get_credit_status`/`get_work_orders`/`get_memory` → `OK`.

### Cross-relevance

- `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md` **F-07 (High)** and `stage-4-tending.md:25,33`: previously `dry_run:true` skipped `PHASE_NOT_ALLOWED` and invoked the handler on **real** state because field-work tools are not in `DRY_RUN_DOMAINS`. Current source fixes the mutation hazard at `dispatcher.ts:882-896` and removes the phase-gating bypass — but the fix also removed the documented preview path. The v2 README (`:19`) still lists "prompt guidance and transcript caps" and dry-run safety as fixed.
- `agent-readiness-v2/risk-first-insurance-farmer/stage-1-orientation.md:22` (RF-16) and `large-crew-multi-foreman-farmer/stage-2-org-design.md:20` (CF-7): reads rejected in reflection. Current code allows `get_` reads except `get_observation` — **largely fixed**.
- `agent-readiness-v2/adaptive-strategy-switching-farmer/stage-5-pivot-exit-and-rescope.md:8` quotes the same Night-gate doc claim, now stale for dry-run.

### Assessment

**Partial.** The safety-critical half (mutations cannot write at Night) is solid; the agent-facing half (a safe preview path at Night) is not. No state corruption was observed. See finding F-01.
