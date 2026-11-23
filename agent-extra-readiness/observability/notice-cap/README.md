# Notice-cap farmer — readiness audit index

Scope: one narrow systems lens — **do notice truncation, id-sort and counting keep the agent's view stable and honest?** The audit adopts a fixed-seed (`--seed 1`) agent that sets a standing night rule to provoke an enabling-tool notice burst, plays a full 365-day season through the public tool surface, and reads `noticeCount` beside the visible notice list at each phase. It does not audit broad profitability, enterprise tech trees, or the farmer's home life. The reported count is the total (`state.notices.length`), so this audit never claims the count understates drops; notices have no severity field, so no severity-based prioritization is assumed.

## Probe setup

All results below were produced from the live tree with the working Bun at `/workspace/.tools/bun` (project declares Bun ≥ 1.3.14) and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-02`. No live model provider was invoked. All probes parsed and ran against the live sources; no transient-edit mirror was needed. Probe scripts live in `/tmp/opencode/probe-observability-02/` and are not part of the deliverable.

Probes actually executed:

| Probe | Command (with `export PATH="/workspace/.tools:$PATH"`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-02`) | Observed |
|---|---|---|
| Smoke gate | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced:4`, final clock day 2 morning, hash `e4f7b0d0…` |
| Baseline season (no rule) | `bun /tmp/opencode/probe-observability-02/explore.ts` | 1460 ticks; `noticeCount` 453, visible 100, dropped 353; **zero** enabling-tool notices |
| Main 8-stage probe | `bun /tmp/opencode/probe-observability-02/noticecap.ts` (`createRun` → `createSession` → `invokeTool set_automation` → 1460 × `endPhase` → `invokeTool get_observation`/`get_notices` → `buildObservation` ×2 → `assertStateInvariants`) | registry 419 tools; 365 `AUTOMATION_EXECUTED` notices; final `noticeCount` 822, visible 100, dropped 722; enabling notices visible 37 / dropped 328; first notice `NOTICE-AUTO-0-1-0` dropped; ids sorted by id `true`; days monotonic `false`; `noticeCount === state.notices.length` `true`; no severity anywhere; 822 unique ids; invariant `ok`; hash `2f337af5…` |
| Tool availability sanity | `bun /tmp/opencode/probe-observability-02/avail.ts` | `availableTools(session)` count 406, includes `get_observation` and `get_notices` |
| Raw notice path | `bun /tmp/opencode/probe-observability-02/raw-notices.ts` | `get_notices` returns keys `[id,day,yearIndex,phase,code,message]`; enabling notice `hasEnablingTool:false`; same id in `get_observation` has `enablingTool:'get_action_capacity'` |
| Provider prompt trim | `bun /tmp/opencode/probe-observability-02/prompt-trim.ts` (`buildDayPrompt(session,0,12000)` at season end) | `noticeCount` 822, visible 100, prompt shows **25** notices, **0** with `enablingTool`; `window.trimmedSections:['notices','yesterday']`, `overflow:true`, `estimatedChars:16518` |
| Delayed-observability year rollover | `bun /tmp/opencode/probe-observability-02/delayed.ts` | clock year 1 day 1; 100 visible notices (all year 0), `applyObservability(level:'delayed')` leaves **0** notices |

No report value was hand-authored: every number above is from an actual command/probe run.

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — is `get_observation` registered, routed and callable from a fixed-seed run?
2. [Notice production](02-notice-production.md) — which systems emit notices and how `uniqueNoticeId` marks each event.
3. [Cap mechanics](03-cap-mechanics.md) — the last-100 slice and a burst that pushes late notices out.
4. [Id-sort semantics](04-id-sort-semantics.md) — is the truncated slice id-sorted and stable across phases?
5. [Count integrity](05-count-integrity.md) — `noticeCount` reports the total while the list is truncated.
6. [Enabling-tool loss](06-enabling-tool-loss.md) — dropped notices can carry an enabling tool; no severity field exists.
7. [Dedup](07-dedup.md) — do distinct events collide or fan out into misleading duplicates?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a 365-day year produce honest truncation evidence, or is the mechanic cosmetic?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — enabling-tool notices are dropped at the 100-cap (37/365 survive) and again by the provider prompt's last-25 trim (0 survive); the decision-time prompt contains no enabling-tool notice in a seed-1 season.
2. **High** — `get_notices` is the full-history recovery path but returns raw notices with no `enablingTool`; the actionable hint exists only on the truncated observation slice.
3. **Medium** — two of the five `noticeEnablingTool` mappings (`MACHINE_BREAKDOWN`, `ELEVATOR_REJECTED`) are dead: neither string is ever a `NoticeState.code`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/core-primitives.md#Identifiers`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Observation and result caching`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/design-decisions.md#Hash order`, `lat.md/providers.md#Session loop`, `lat.md/state-seams.md#Field and records`, `lat.md/invariants.md#Invariant hub`, `lat.md/scheduler.md#Standing night automations`.
