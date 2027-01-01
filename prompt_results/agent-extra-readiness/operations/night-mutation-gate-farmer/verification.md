# Verification

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | Symbol read in the current tree; file presence, export status and live callers checked. |
| `runtime-probed` | Executed with `bun run` against the real dispatcher, fixed seed `"1"`. |
| `test-verified` | Behaviour pinned by an existing test in `tests/`. |
| `docs-verified` | Statement checked against the non-test `lat.md` documentation. |
| `reference-artifact` | Committed seed-1 artifact under `docs/reference/`. |

## Probes

All probes create a fresh run with `createRun({ seed: '1' })` and drive the
public dispatcher (`createSession`, `invokeTool`, `invokeBatch`,
`availableTools`). When a Night clock is needed the probe writes a canonical
Night clock (`{ yearIndex: 0, day: 1, phase: 'night', ticks: 3 }`) and calls
`assertStateInvariants` to confirm the clock is the canonical tick-3 clock.

| Probe | What it does | Output |
|---|---|---|
| `probes/probe-night-gate-surface.seed1.ts` | Normal-play cascade, forced Night orientation, read/dry-run/mutation/alias/batch probes, `end_phase` escape | `probes/probe-night-gate-surface.seed1.out` |
| `probes/probe-night-gate-sweep.seed1.ts` | Invokes every provider-visible tool whose declared phase includes `night` (221 tools) and classifies the result | `probes/probe-night-gate-sweep.seed1.out` |
| `probes/probe-night-gate-multiday.seed1.ts` | 10 consecutive days, each with a Night mutation attempt; then a day-365 Night boundary | `probes/probe-night-gate-multiday.seed1.out` |

Commands:

```sh
bun run prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/probes/probe-night-gate-surface.seed1.ts
bun run prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/probes/probe-night-gate-sweep.seed1.ts
bun run prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/probes/probe-night-gate-multiday.seed1.ts
```

## Source anchors verified

| Anchor | Status | Evidence |
|---|---|---|
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | Resolves; night gate at ~1280-1300 | `source-verified`, `runtime-probed` |
| `src/farmbench/tools/dry-run.ts#invokeDryRun` | Resolves; clones state and args | `source-verified` |
| `src/farmbench/tools/dry-run.ts#withDryRun` | Resolves; live caller `withDryRunEntries` | `source-verified` |
| `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` | 11 domains, matches `lat.md/tool-domains.md` | `source-verified`, `docs-verified` |
| `src/farmbench/tools/registry.ts#toolAcceptsDryRun` | Resolves; live callers in dispatcher and validation | `source-verified` |
| `src/farmbench/tools/registry-types.ts#isReadOnlyTool` | Resolves; name-prefix or explicit flag | `source-verified` |
| `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` | Resolves; phase declared check | `source-verified` |
| `src/farmbench/engine/clock.ts#isInteractivePhase` | Resolves; `night.interactive === false` | `source-verified` |
| `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` | Resolves; evening → night → morning in one call | `source-verified`, `runtime-probed` |
| `src/farmbench/runner/dispatcher.ts#availableToolsForSession` | Resolves; filters reflection reads only, not night | `source-verified` |
| `src/farmbench/tools/registry.ts#availableToolsForState` | Resolves; phase filter only | `source-verified` |
| `src/farmbench/engine/observe.ts#buildObservation` | Resolves; returns `phase` and `rounds` | `source-verified`, `runtime-probed` |
| `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` | Resolves; `dry_run` accepted as boolean | `source-verified` |
| `src/farmbench/tools/registry.ts#TOOL_NAME_ALIASES` | 7 aliases; all preserve read-only class | `source-verified`, `runtime-probed` |
| `src/farmbench/runner/dispatcher.ts#invokeBatch` | Resolves; per-call `invokeToolInternal` | `source-verified`, `runtime-probed` |

Every cited helper has at least one live caller (`withDryRun` ← `withDryRunEntries`
← `registry.ts:887`; `invokeDryRun` ← `withDryRun`; `toolAcceptsDryRun` ←
`dispatcher.ts:1248` and `tool-validation.ts:260`; `isInteractivePhase` ←
`dispatcher.ts:1285`).

## Tests cross-checked

- `tests/unit/agent-readiness-wave-h.test.ts:229-246` — asserts that a
  `dry_run: true` call on a mutating tool at Night returns `PHASE_NOT_ALLOWED`
  (`"night previews are gated"`). This matches the code and contradicts
  `lat.md/simulation.md#Phase clock`.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:176` — wrong-phase tools
  reject with `PHASE_NOT_ALLOWED`.

## Limitations

- **No live 365-day dispatcher year was run.** One `end_phase` on seed 1 costs
  roughly 0.2-0.5 s in this environment, and the task note states ~10 s+ per
  simulated day; 365 days would be prohibitive. Year-scale evidence is therefore:
  1. a 10-day fixed-seed walk (10/10 Night mutations blocked, 0 state leaks),
  2. a day-365 Night boundary probe (`end_phase` rolls to year 1, day 1, tick
     1460), and
  3. the committed seed-1 reference artifact
     `docs/reference/scripted-year-baseline.json` (attempt seed `"1"`,
     `outcome: "completed"`, `terminalNavCents: 12064668`,
     `profitCents: -23045970`, `finalHash: 362bcd64…`).
- The committed reference year does **not** exercise the gate: the scripted
  driver (`src/farmbench/runner/scripted-day-loop.ts:675-681`) advances with
  `end_phase` (evening cascade) and `end_day` in reflection, and never makes a
  tool call while `clock.phase === 'night'`. See
  [08-evidence-settlement.md](08-evidence-settlement.md#what-the-committed-seed-1-year-does-and-does-not-prove).
- Night sessions were produced by writing a canonical Night clock (tick 3) into
  a fresh session, matching the "resumed or forced night session" scenario in
  `lat.md/simulation.md#Phase clock`. There is no public tool that leaves a
  session in Night (see [01-orientation.md](01-orientation.md)), so this is the
  only way to reach the gate.

---

## Post-fix verification (2026-12-31)

Commands run against the fixed tree (targeted only, no full sweeps):

| Command | Result |
|---|---|
| `bun test tests/unit/runner/night-mutation-gate.test.ts` | 6 pass / 0 fail (93.4 s) — covers F1–F6 |
| `bun test tests/unit/runner/dispatcher-phase-stress-readiness.test.ts` | 7 pass / 0 fail — night dry-run, night tool surface, batch rollback |
| `bun test tests/unit/agent-readiness-wave-h.test.ts -t "dry-run boundary"` | 1 pass / 0 fail — `night previews stay callable` |
| `bun test tests/unit/extra-four-phase-clock-farmer.test.ts` | 4 pass / 0 fail |
| `bun test tests/unit/engine/p2-observation-market-paths.test.ts tests/unit/engine/observation-delta-integrity.test.ts` | 17 pass / 1 pre-existing fail (marketReport fields added outside this scope); the `rounds` assertions passed |
| `bun run prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/probes/probe-night-gate-after-fix.seed1.ts` | exit 0 — output in `probes/probe-night-gate-after-fix.seed1.out` |
| `bun run prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/probes/probe-night-gate-sweep.seed1.ts` | exit 0 — output in `probes/probe-night-gate-sweep.after-fix.out` (228 night tools: 39 non-read-only → 0 leaks, 189 read-only → 0 gaps, 0 mutations) |
| `bunx biome check --diagnostic-level=error <touched TS files>` | 0 errors |
| `bunx lat check` | no diagnostics naming `simulation.md` (300 pre-existing repo-wide errors remain; none in this change) |

Post-fix probe highlights (`probe-night-gate-after-fix.seed1.out`):

```
end_phase#3 ... data.phase=morning data.day=2 skippedPhases=["night"]
observation rounds: {"used":0,"left":0,"max":0,"phase":"night","interactive":false}
availableTools=467 non-read-only=278 non-callable=0
record_spill dry_run=true: code=OK dryRun=true stateChanged=false
record_spill (live): code=PHASE_NOT_ALLOWED stateChanged=false
buy_machine: PHASE_NOT_ALLOWED {"enablingTool":"end_phase"}
end_day: NOT_IN_REFLECTION {"enablingTool":"end_phase"}
end_phase: OK data.phase=morning clock=morning@4
```

Note on the old probe: `probes/probe-night-gate-surface.seed1.out` is retained
unmodified as audit evidence. Re-running it today fails its forced-night
`end_phase` step because the tree now enforces a livestock individual-rows
invariant on a fresh state whose clock was forged to tick 3 without settling
ticks 1–2; the new `probe-night-gate-after-fix` advances to evening before
forcing the canonical night tick and passes.
