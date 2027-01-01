# Findings and fixes

Severity-ranked for the Night mutation gate lens. Each finding names either a
file/symbol pair with its live-caller chain or a fixed-seed `--seed 1`
dispatcher probe.

---

## F1 — High — Night is unreachable in the standard loop; the gate is never exercised

**Evidence.** `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase`
advances once and, when the completed phase was `evening` and the result is
`night`, advances a second time (`night → morning`) in the same `end_phase`
call. Probe `probes/probe-night-gate-surface.seed1.out`:

```
end_phase#2 code=OK -> day=1 tick=2 phase=evening
end_phase#3 code=OK -> day=2 tick=4 phase=morning
```

Ticks 0–4 are morning/afternoon/evening/night/morning, so tick 3 (Night) was
committed inside call #3 without the session ever resting there. The scripted
driver (`src/farmbench/runner/scripted-day-loop.ts:675-681`) behaves the same
way, so the committed seed-1 year never calls a tool in Night.

**Consequence.** `lat.md/simulation.md#Phase clock` promises that "a resumed or
forced night session rejects mutations with `PHASE_NOT_ALLOWED`", but no public
tool path produces a night session. The gate is a defensive invariant for
persisted/resumed runs, not an agent-facing behaviour — and the 365-day year
cannot evidence it.

**Fix.** Pick one and make the docs match:
- (docs-only, smallest) add a sentence to `lat.md/simulation.md#Phase clock`
  that the standard `end_phase` evening cascade commits Night and Morning in one
  call, so Night is only reachable via a resumed session whose clock is
  `night`; and add a regression test that resumes such a state.
- (observable trace) in `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase`
  / `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`isEndPhase` branch,
  ~1691-1726), publish the phases crossed by `end_phase` (for example
  `data.skippedPhases: ['night']`) so the agent can see that Night ran.
- (full fix, if Night sessions are intended) expose a resume/explicit-night path
  and document it in the prompt surface.

---

## F2 — Medium — `dry_run` previews are refused at Night, contradicting the docs

**Evidence.** `lat.md/simulation.md#Phase clock` — "read-only reads, `dry_run`
previews (which run on cloned state), and phase-advance tools remain callable".
Code: `src/farmbench/runner/dispatcher.ts#invokeToolCore` sets
`rejectionRead = isReadOnlyTool(tool)` (~1234) and the night gate (~1281-1300)
has no `dry_run` exemption. `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`
(excludes `observe`) means every dry-run-capable tool is a mutation.

Probe `probes/probe-night-gate-surface.seed1.out`:

```
plant_field dry_run=true: code=PHASE_NOT_ALLOWED reason="night is non-interactive; commit actions before end_phase"
buy_machine dry_run=true: code=PHASE_NOT_ALLOWED
get_field_status dry_run=true: code=VALIDATION_ERROR (/dry_run not supported)
```

Existing test `tests/unit/agent-readiness-wave-h.test.ts:229-246` ("night
previews are gated") asserts the current code, so the doc is the outlier.

**Fix (decide which contract wins).**
- To honour the docs: in `src/farmbench/runner/dispatcher.ts#invokeToolCore`,
  compute `const preview = asRecord(args)['dry_run'] === true &&
  toolAcceptsDryRun(name)` and add `!preview` to the night-gate condition (the
  existing `dry_run` support check at ~1248 and the `withDryRun` wrapper in
  `src/farmbench/tools/dry-run.ts#withDryRun` already keep this side-effect
  free). Then update the wave-h test to expect the preview.
- Or, to keep the current behaviour: replace the "dry_run previews … remain
  callable" clause in `lat.md/simulation.md#Phase clock` with "dry-run previews
  are also gated at night; only read-only reads and `end_phase` remain callable".

---

## F3 — Medium — 40 non-read-only tools are advertised at Night, 38 guaranteed to fail

**Evidence.** `src/farmbench/runner/dispatcher.ts#availableToolsForSession`
filters the reflection window down to read-only tools, but returns the Night
window unfiltered from `src/farmbench/tools/registry.ts#availableToolsForState`
(which only checks `tool.phase`). Probe
`probes/probe-night-gate-surface.seed1.out`:

```
availableTools at night = 223 | advertised non-read-only = 40
sample: plant_field, inspect_pivot, harvest_field, scout_field, soil_test, apply_manure, file_force_majeure, get_advice
```

Only `end_phase` and `end_day` survive the gate; the other 38 are
`PHASE_NOT_ALLOWED` (see [05-mutation-block.md](05-mutation-block.md)).

**Fix.** In `src/farmbench/runner/dispatcher.ts#availableToolsForSession`, add
the non-interactive branch next to the reflection filter:

```ts
if (!isInteractivePhase(phase)) {
  return tools.filter(
    (tool) =>
      isReadOnlyTool(tool) ||
      tool.name === 'end_phase' ||
      tool.name === 'end_day',
  );
}
```

Keep `availableToolsForState` phase-only so operator/UI callers still see the
whole registry.

---

## F4 — Medium — `PHASE_NOT_ALLOWED` hint is a dead end at Night

**Evidence.** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (~1218-1227)
returns `enablingTool: 'advance_one_day'` for any tool that fails
`isToolAvailableInPhase`. At Night that points at a tool that is itself declared
`phase: 'M/A/E'` (`src/farmbench/tools/registry/labor.ts:867-879`) and is
refused with the same hint. Probe
`probes/probe-night-gate-surface.seed1.out`:

```
buy_machine:     PHASE_NOT_ALLOWED {"declaredPhase":"M/A/E","enablingTool":"advance_one_day"}
advance_one_day: PHASE_NOT_ALLOWED {"declaredPhase":"M/A/E","enablingTool":"advance_one_day"}
plant_field:     PHASE_NOT_ALLOWED {"reason":"night is non-interactive; commit actions before end_phase"}
```

**Fix.** In `src/farmbench/runner/dispatcher.ts#invokeToolCore`, pick the hint
from the clock phase:

```ts
enablingTool: isInteractivePhase(session.run.state.clock.phase)
  ? 'advance_one_day'
  : 'end_phase',
```

---

## F5 — Low — `list_sensors` is a pure read but blocked at Night

**Evidence.** `src/farmbench/tools/registry/info-value.ts:51` registers
`list_sensors` with `phase: '*'` and no `readOnly`; `isReadOnlyTool` therefore
classifies it as a mutation. Probe
`probes/probe-night-gate-surface.seed1.out`:

```
list_sensors: code=PHASE_NOT_ALLOWED status=rejected stateChanged=false
```

Daytime call leaves the state hash unchanged (`OK`, `stateChanged=false`).

**Fix.** Set `readOnly: true` on the `list_sensors` entry in
`src/farmbench/tools/registry/info-value.ts`. (Optionally also set
`readOnly: true` for `list_machine_auction` and `get_*`-aliased pure reads; they
are M/A/E so they cannot be called at Night today, but the flag is the
authority.)

---

## F6 — Low — the committed seed-1 365-day reference year cannot evidence the gate

**Evidence.** `docs/reference/scripted-year-baseline.json` seed `"1"` is a
completed 365-day year (`terminalNavCents: 12064668`, `finalHash: 362bcd64…`),
but `src/farmbench/runner/scripted-day-loop.ts:675-681` advances with
`end_phase` (evening cascade) and `end_day` (reflection) only — no tool call is
made in a Night phase (see [08-evidence-settlement.md](08-evidence-settlement.md)).

**Fix.** Publish a small deterministic seed-1 "night-resume" scenario in
`src/farmbench/runner/scenario-library.ts` (construct a session at
`{yearIndex: 0, day: 1, phase: 'night', ticks: 3}`, attempt a mutation, assert
`PHASE_NOT_ALLOWED`, end the phase) and surface its transcript in the reference
artifact so the year-scale evidence covers the gate.

---

## F7 — Info — `invokeDryRun` is a public helper that bypasses the gate

`src/farmbench/tools/dry-run.ts#invokeDryRun` is exported through
`src/farmbench/public/ops-tools.ts` and calls `tool.invoke` on a
`structuredClone`, bypassing `invokeToolCore` and therefore the Night gate. It
returns the original state and only emits a digest, so there is no live-state
leak; recorded for completeness, no fix required.

---

## F8 — Info — gate correctness (passing)

Verified working, no change needed:

- one gate in `src/farmbench/runner/dispatcher.ts#invokeToolCore` precedes
  schema validation and handler execution;
- 221 tool sweep at Night: 38/38 non-read-only refused, 183/183 read-only
  admitted, 0 state-hash changes (`probes/probe-night-gate-sweep.seed1.out`);
- aliases resolve through `TOOL_NAME_ALIASES` and keep the canonical read-only
  class (`probes/probe-night-gate-surface.seed1.out`);
- `invokeBatch` re-enters `invokeToolCore` per atomic call and refuses misplaced
  phase tools with `PHASE_ADVANCEMENT_NOT_FINAL`;
- `end_phase` leaves Night, including across the year boundary (day 365 →
  year 1 day 1, tick 1460).

---

## Implementation status (2026-12-31)

All findings below were re-derived against the current tree and fixed or
verified. Post-fix evidence: `probes/probe-night-gate-after-fix.seed1.ts` +
`.out` and `probes/probe-night-gate-sweep.after-fix.out`.

### F1 — High — Night is unreachable in the standard loop — **Implemented and verified**

- **Files/symbols changed:**
  - `src/farmbench/runner/dispatcher.ts#invokeToolCoreInner` (`isEndPhase`
    branch): the `end_phase` response now reports the committed phase/day and
    sets `skippedPhases: ['night']` when the evening close commits Night and
    Morning in one call. (This also fixes the stale pre-advance `phase`/`day`
    that the clock handler returned.)
  - `src/farmbench/tools/tool-codes.ts#withObservationRounds` and
    `src/farmbench/engine/observe.ts#Observation.rounds`: the published round
    block now carries `interactive` (`false` at night), so the agent sees the
    non-interactive policy rather than only `max: 0`.
  - `lat.md/simulation.md#Phase clock`: documents the evening cascade
    (`skippedPhases: ['night']`), that Night is only observable in a resumed or
    forced night session, the filtered night tool surface, `rounds.interactive`,
    and the `end_phase` hint.
- **Evidence:**
  - `bun test tests/unit/runner/night-mutation-gate.test.ts` (6/6 pass):
    `end_phase from evening commits night and morning and reports skippedPhases`;
    `forced night session reports interactive:false and admits read-only reads`.
  - `probes/probe-night-gate-after-fix.seed1.out` §1:
    `end_phase#3 ... data.phase=morning data.day=2 skippedPhases=["night"]`.
- **Intentional behavior change:** `end_phase`'s `data.phase`/`data.day` now
  describe the state *after* the advance (previously they described the closed
  phase), and an evening close adds `skippedPhases: ['night']`.

### F2 — Medium — `dry_run` previews are refused at Night — **Implemented and verified**

- **Files/symbols changed:**
  - `src/farmbench/runner/dispatcher.ts#invokeToolCoreInner`:
    `nightDryRunPreview = isDryRunPreview(name, args) && phase !== 'reflection' &&
    !isInteractivePhase(clockPhase)` exempts cloned-state previews from both the
    phase-availability check and the night gate.
  - `src/farmbench/runner/dispatcher.ts#availableToolsForSession`: the night
    branch advertises dry-run-capable tools so the preview path stays reachable.
  - `tests/unit/agent-readiness-wave-h.test.ts` (updated by the dry-run fix)
    now asserts `"night previews stay callable"`.
- **Evidence:**
  - `bun test tests/unit/agent-readiness-wave-h.test.ts -t "dry-run boundary"`:
    1 pass (`unsupported dry_run is rejected and night previews stay callable`).
  - `bun test tests/unit/runner/dispatcher-phase-stress-readiness.test.ts`:
    `dry_run previews remain callable at night while mutations stay blocked` pass.
  - `probes/probe-night-gate-after-fix.seed1.out` §4:
    `record_spill dry_run=true: code=OK dryRun=true stateChanged=false`.
- **Intentional behavior change:** a `dry_run: true` call on a preview-capable
  tool now runs at night on cloned state and leaves the live state untouched;
  the same call without `dry_run` is still `PHASE_NOT_ALLOWED`.

### F3 — Medium — 40 non-read-only tools advertised at Night — **Implemented and verified**

- **Files/symbols changed:**
  - `src/farmbench/runner/dispatcher.ts#availableToolsForSession`: the night
    window now filters the registry to tools the night gate admits (read-only
    reads, `end_phase`, `end_day`, and dry-run-capable previews). Non-callable
    mutations such as `update_memory` are no longer advertised.
- **Evidence:**
  - `probes/probe-night-gate-after-fix.seed1.out` §2:
    `availableTools=467 non-read-only=278 non-callable=0` — every advertised
    tool is callable at night (read, clock tool, or dry-run preview).
  - `bun test tests/unit/runner/dispatcher-phase-stress-readiness.test.ts`:
    `night advertises only callable tools and charges no phantom rounds` pass.
  - `bun test tests/unit/runner/night-mutation-gate.test.ts`: asserts
    `get_observation`/`end_phase` advertised and `update_memory` hidden.
- **Intentional behavior change:** the night advertisement includes dry-run
  preview-capable tools because F2 makes those previews callable; previously
  the unfiltered list advertised mutations that could not be called at all.

### F4 — Medium — `PHASE_NOT_ALLOWED` hint is a dead end at Night — **Implemented and verified**

- **Files/symbols changed:**
  - `src/farmbench/runner/dispatcher.ts#invokeToolCoreInner`: the
    `isToolAvailableInPhase` rejection now sets
    `enablingTool: isInteractivePhase(clockPhase) ? 'advance_one_day' : 'end_phase'`.
  - `src/farmbench/runner/dispatcher.ts` (`end_day` `NOT_IN_REFLECTION` branch):
    the recovery hint also resolves to `end_phase` at night.
- **Evidence:**
  - `probes/probe-night-gate-after-fix.seed1.out` §5:
    `buy_machine: ... "enablingTool":"end_phase"`,
    `end_day: code=NOT_IN_REFLECTION ... "enablingTool":"end_phase"`.
  - `bun test tests/unit/runner/night-mutation-gate.test.ts`:
    `night rejections point the enablingTool hint at end_phase` pass.

### F5 — Low — `list_sensors` pure read blocked at Night — **Implemented and verified**

- **Files/symbols changed:**
  - `src/farmbench/tools/registry/info-economy.ts#get_sensors`: the
    `list_sensors` read was superseded by `get_sensors` (which is read-only via
    its `get_` prefix and now also carries explicit `readOnly: true`). The
    registry no longer contains `list_sensors`.
- **Evidence:**
  - `probes/probe-night-gate-after-fix.seed1.out` §3:
    `get_sensors: code=OK stateChanged=false`; `get_advice` (a paid read) stays
    `PHASE_NOT_ALLOWED`.
  - `probes/probe-night-gate-sweep.after-fix.out`:
    `provider-visible tools with night in declared phase: 228`,
    `non-read-only: 39`, `read-only: 189`, `GATE LEAKS: 0`,
    `READ SURVIVAL GAPS: 0`, `READ-ONLY CALLS THAT MUTATED STATE: 0`.
  - `tests/unit/runner/night-mutation-gate.test.ts` read loop includes
    `get_sensors` and asserts `OK`.

### F6 — Low — committed seed-1 reference year cannot evidence the gate — **Implemented and verified**

- **Files/symbols added:**
  - `tests/unit/runner/night-mutation-gate.test.ts`:
    `seed-1 night-resume scenario keeps the gate live end-to-end` (advances to
    evening, resumes the canonical night clock, asserts the mutation is
    `PHASE_NOT_ALLOWED` with no state change, then `end_phase` escapes).
  - `probes/probe-night-gate-after-fix.seed1.ts` (+ `.out`): seed-1 night-resume
    transcript with `skippedPhases`, read/dry-run survival, mutation block,
    hints, aliases, batch, and `end_phase` escape.
- **Reference artifact comparability:** `docs/reference/scripted-year-baseline.json`
  was **not regenerated** (golden/reference regeneration is excluded for this
  run). The committed artifact is still produced by the scripted driver, which
  never rests in Night; it remains comparable for its original hash but still
  does not evidence the Night gate. The gate is evidenced by the deterministic
  seed-1 night-resume test/probe above instead.

### F7 — Info — `invokeDryRun` bypasses the gate — **Verified, no live-state leak**

- `src/farmbench/tools/dry-run.ts#invokeDryRun` still runs on a
  `structuredClone` and returns the original state; the post-fix probe confirms
  `stateChanged=false` for night previews. No change required.

### F8 — Info — gate correctness (passing) — **Re-verified**

- `probes/probe-night-gate-after-fix.seed1.out` §5–§6: mutations, aliases and
  batch atomic calls all re-enter the gate; `end_phase` escapes Night.
- `probes/probe-night-gate-sweep.after-fix.out`: 39/39 non-read-only tools
  refused, 189/189 read-only tools admitted, 0 state mutations.
