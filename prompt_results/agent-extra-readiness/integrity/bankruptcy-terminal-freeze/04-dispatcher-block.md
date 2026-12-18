# Stage 4 — Dispatcher block: are non-reflect, non-`get_` calls blocked after termination?

Status: **WORKS (blocking) / PARTIAL (precedence and status)**

## The predicate

`isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts:17-24`):

```ts
if (tool.name === 'reflect') return false;
if (tool.readOnly === false) return true;
return !(tool.readOnly === true || tool.name.startsWith('get_'));
```

Live callers (only two):

1. `invokeToolCore` guard at `src/farmbench/runner/dispatcher.ts:1285-1295`.
2. `availableTools` terminal filter at `src/farmbench/runner/dispatcher.ts:1718-1726`.

Both single-call and batch paths reach the guard: `invokeTool`/`invokeBatch` → `invokeToolInternal` →
`invokeToolDispatch` → `invokeToolCore` (`dispatcher.ts:944-966, 1766-1858`), and `invokeDirectTool`
(`src/farmbench/runner/scripted.ts:990-1005`) calls the same `invokeToolCore`. The provider tool list is derived from
`availableTools` (`src/farmbench/providers/prompt.ts:1070-1088`), so the model is not even offered mutations after
bankruptcy.

Read-only flags sampled across the registry are honest: the only paid `get_` tool (`get_advice`,
`src/farmbench/tools/registry/info-advice.ts:244`) declares `readOnly: false` and is blocked; non-`get_` tools marked
`readOnly: true` (e.g. `advance_aquaculture_night`, `src/farmbench/tools/registry/crop-animal-expansion.ts:812-841`) are
previews that return the state unchanged.

## Guard precedence: documented vs actual

`lat.md/runner-internals.md#Guards, limits, and validation` and the header of `invoke-guards.ts:1-7` document:

`ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`

Actual order in `invokeToolCore`:

| Order | Guard | Location |
|---|---|---|
| 1 | callId length / conflict | `dispatcher.ts:1004-1038` |
| 2 | idempotency cache | `dispatcher.ts:1039-1043` |
| 3 | `ROUND_BUDGET_EXHAUSTED` | `dispatcher.ts:1095-1106` |
| 4 | `PAYLOAD_TOO_LARGE` | `dispatcher.ts:1125-1137` |
| 5 | `UNKNOWN_TOOL` (+ 3-strike lock) | `dispatcher.ts:1149-1176` |
| 6 | `PHASE_NOT_ALLOWED` (tool's declared phase) | `dispatcher.ts:1178-1192` |
| 7 | `EXTERNAL_LABOR_DISABLED` / dry-run / undefined args | `dispatcher.ts:1195-1240` |
| 8 | `PHASE_NOT_ALLOWED` (night is non-interactive) | `dispatcher.ts:1242-1262` |
| 9 | `TOOL_NOT_AVAILABLE` (prerequisite) | `dispatcher.ts:1264-1283` |
| 10 | **`BANKRUPT`** | `dispatcher.ts:1285-1295` |
| 11 | availability `PHASE_NOT_ALLOWED` / `NO_CREW` | `dispatcher.ts:1297-1326` |
| 12 | `LIMIT_REACHED` | `dispatcher.ts:1328-1344` |

### BT-05 (Medium) — `PHASE_NOT_ALLOWED` wins over `BANKRUPT`

In the night phase, a post-bankruptcy mutation that is not phase-`*` returns `PHASE_NOT_ALLOWED` from step 8 before
`BANKRUPT` is evaluated; any tool outside the current phase returns `PHASE_NOT_ALLOWED` from step 6. Once the round
budget is exhausted, step 3 returns `ROUND_BUDGET_EXHAUSTED`. `end_phase`/`end_day` are the only tools that reach
`BANKRUPT` in the night guard, because they are phase-`*`.

Chain: `invokeTool` → `invokeToolCore` (`dispatcher.ts:1084`) → phase checks (`1178`, `1242`) → `BANKRUPT` (`1285`).

Impact: the run is still blocked, so there is no settlement leak here. But the agent receives a *non-terminal* reason
for a terminal run, which can make it retry in another phase or conclude it is merely out of budget. It also contradicts
the published guard contract. Note that `ROUND_BUDGET` before `BANKRUPT` is the documented order, so that masking is by
design; the phase guards are not.

**Fix:** move the `BANKRUPT` block above both phase guards (ideally to the documented position, just after the
prerequisite check, and move the prerequisite check before the phase checks to match the documented order), or revise
the docs and the `invoke-guards.ts` header if the current order is intentional.

## Other seams

### BT-11 (Low) — the idempotency cache survives termination

`invokeToolDispatch` returns a cached envelope (`dispatcher.ts:1039-1043`) before `invokeToolCore` runs the terminal
guard. The cache is cleared on phase advance (`dispatcher.ts:824-827` inside `closePhaseAtRoundLimit`), but that
function returns early when `endPhase` is frozen (`dispatcher.ts:804-808`), so in the terminal state the cache persists.
Replaying a successful pre-bankruptcy call with the same callId and args returns its old `OK` envelope after bankruptcy
without running anything.

Chain: `invokeTool` → `invokeToolInternal` → `invokeToolDispatch` cache hit (`1039-1043`) → guard at `1285` never
reached.

Impact: no farm-state mutation, but a false success signal in the terminal state. **Fix:** skip the idempotency cache
when `bankruptcyReason(session.run.state) !== null`, or clear the cache when the terminal state is first observed.

### BT-10 (Low) — contradictory terminal contracts in tests/docs

- `tests/unit/runner/tool-dispatcher-continued.test.ts:69` asserts `availableTools(session)` equals `[]` for a bankrupt
  session.
- `tests/unit/runner/bankruptcy-gate.test.ts:36-50` asserts the same list contains `get_insolvency_status` and
  `get_observation` and excludes `plant_field`.

Both cannot pass with `availableTools` (`dispatcher.ts:1718-1726`). The second matches the documented contract
(`runner-internals.md`: terminated runs keep reads). The first is stale, and it is also the assumption the provider day
loop relies on (stage 8, BT-01).

Also, `lat.md/tests/unit-scoring.md` says the nav-basis test pins "a clean attempt keeps `navBasis: 'holding'` and stays
rankable while a bankrupt one is forced", but `tests/unit/scoring/nav-basis.test.ts:88-111` contains only the completed
season case; there is no bankrupt season-manifest test.

**Fix:** delete/repair the stale `[]` assertion, and add a bankrupt season-manifest test that asserts
`outcome: 'bankrupt'`, `navBasis: 'forced'`, `failureClass: null` and `excludedFromRanking: false`.
