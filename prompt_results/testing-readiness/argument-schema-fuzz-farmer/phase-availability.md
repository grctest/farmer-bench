# Phase / availability

**Verdict: guarded.** Phase declarations, the dispatcher's non-interactive-night gate, the availability predicate filter, and state prerequisites all fired consistently; `enablingTool` hints were present on the probed prerequisite and labor paths.

## Intent

`lat.md/tools.md#Tool registry`: `providerVisibleTools` hides gated placeholders; `availableToolsForState` filters by phase and farm state. `lat.md/tool-domains.md#Schema fallbacks`: `isToolAvailableInPhase` "applies phase gating to every entry." `lat.md/simulation.md#Phase clock`: four phases per day, night non-interactive with zero rounds; `invokeToolCore` "rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable." `lat.md/simulation.md#Phase clock` also says phase-lock rejections report `lockedUntilPhase` so agents know a 3-strike lock clears next phase (`lat.md/tools.md#Observations`).

## Reality (code-traced)

- `src/farmbench/tools/registry-types.ts:101-107` `PHASE_CODES`; `:111-119` `isToolAvailableInPhase` — `'*'` or a slash-split phase list.
- `src/farmbench/tools/registry.ts:409-431` `TOOLS_BY_PHASE`; `:443-446` `toolsForPhase`; `:448-456` `availableToolsForState` applies `tool.available(state)`; `:458-461` `providerVisibleTools`.
- `src/farmbench/runner/dispatcher.ts:409-424` `availableToolsForSession` — phase filter, plus a reflection window that keeps memory/`end_day`/`reflect`/read-only tools and drops `get_observation`.
- `src/farmbench/runner/dispatcher.ts:913-934` — when the clock phase is non-interactive (night), mutations other than `end_phase`/`end_day` get `PHASE_NOT_ALLOWED`; read-only tools and `get_*` bypass. `:1006-1027` — tools absent from `availableToolsForSession` get `PHASE_NOT_ALLOWED`, with `enablingTool:'hire_worker'` for labor tools when no workers are employed.
- `src/farmbench/runner/dispatcher.ts:973-992` — `tool.prerequisite` not satisfied → `TOOL_NOT_AVAILABLE` with `enablingTool:'buy_livestock'` for livestock. This check runs **before** the availability filter, so the enabling hint is not pre-empted.
- `src/farmbench/tools/livestock/livestock.ts:13-25` — `manage_livestock` declares `available: state.livestock.length > 0` and `prerequisite:'livestock'`.
- `src/farmbench/runner/dispatcher.ts:851-879, 1029-1044` — 3-strike lock returns `LIMIT_REACHED` with `lockedUntilPhase:'next phase'`; `closePhaseAtRoundLimit` (`:558-617`) clears `failureCounts`, `lockedCalls`, `idempotency` on phase close.

## Probe evidence (seed 1)

| Probe | Result | Classification |
|---|---|---|
| `isToolAvailableInPhase(sell_spot, 'morning')` / `('evening')` | `false` / `true` | guarded |
| `sell_spot {}` in morning session | `PHASE_NOT_ALLOWED`, `status:'rejected'`, data `{tool, phase, reason:'night is non-interactive'}` | guarded |
| `sell_spot {}` after two `end_phase` calls (evening) | reaches handler → `INVALID_SALE` (no quote) | guarded |
| `get_observation` in a night/forced session (sibling audit) | `OK` | guarded |
| `assign_task {}` with no crew | `PHASE_NOT_ALLOWED` with `enablingTool:'hire_worker'` | guarded |
| `manage_livestock {action:'feed'}` with probe-only `livestock:[]` | `TOOL_NOT_AVAILABLE` with `enablingTool:'buy_livestock'` | guarded |
| Fresh seed-1 run has 1 herd (`livestock.length===1`, domain `livestock` active), so `manage_livestock` is available and returns `UNKNOWN_ID` for a missing herd id | consistent with state | guarded (code identity noted in `error-stability.md`) |
| `start_work_order {operation:'irrigate_run'}` with no field | `UNKNOWN_FIELD` — no enabling hint (the enabling hint requires a field id) | partially guarded |
| `start_work_order {operation:'irrigate_run', field_id:'F-001'}` | `VALIDATION_ERROR` with `enablingTool:'irrigate_field'`, `reason:'irrigation requires irrigate_field with a depth (mm)'` | guarded |
| `sell_product {product:'corn'}` | `VALIDATION_ERROR` with `redirect:['sell_spot','settle_elevator']` (not bare `NOT_FOUND`) | guarded |
| 3 × unknown tool | `UNKNOWN_TOOL`, `UNKNOWN_TOOL`, `LIMIT_REACHED` + `lockedUntilPhase:'next phase'` | guarded |
| `dry_run` on a night mutation (sibling audit) | `PHASE_NOT_ALLOWED` — availability filter precedes dry-run wrapping | guarded (doc nuance) |

No probe showed a phase-gated mutation executing, a read being blocked at night, or a tool available in a phase its declaration excludes.

## Cross-relevance

- `agent-readiness-v2/crops-only-farmer/stage-6-marketing.md:25` (F-07) notes `sell_spot` is phase `E` only and that broad generated schemas accept `dry_run`; confirmed by the morning/evening probes.
- `agent-readiness-v2/crops-only-farmer/stage-3-work-orders.md:17` (F-13 FIXED) — controlled work orders now reject with `enablingTool`; reproduced for `start_work_order` with a field id.
- `agent-readiness/implementation-status.md:25-29` — recovery alerts for `paused_operator` orders name `repair_machine` + `activate_work_order`; not exercised by this schema-fuzz lens (see sibling phase-stress audit).
- `lat.md/community-welfare.md#Owner work capacity` — owner-capability blocks offer `assign_task`/`delegate_work_order`/`hire_worker`; the dispatcher branch is at `src/farmbench/runner/dispatcher.ts:936-971` and was code-traced but not triggered by fuzz args.
