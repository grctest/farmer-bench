# Night-mutation-gate farmer — readiness audit index

Scope: one narrow systems lens — **does the Night phase actually block mutations while reads, dry runs and phase advance survive?** The audit adopts a profit-seeking `--seed 1` agent, drives the public dispatcher through a 365-day season, deliberately forces/resumes a Night session, and attempts ordinary, dry-run, aliased, argument-variant and batched mutations at the gate. It does not audit broad profitability, market/livestock tech trees, or farm home life and succession.

## Probe setup

All observed results below are from actual command/probe runs through the public tool surface with `bun` (the project declares Bun ≥ 1.3.14; the workspace `bun` is broken, so every command used `export PATH="/workspace/.tools:$PATH"`). No live model provider was invoked. `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-02` was set for every run, and `bun run farmbench smoke --seed 1` passed (`phasesAdvanced: 4`, clock `d2/t4`, state hash `e4f7b0d0…`). Probe scripts were kept outside the tree in `/tmp/opencode/probe-operations-02/` and import source read-only; no `src/`, `tests/`, `lat.md/` or code file was modified and nothing was committed.

Other processes concurrently edited `src/farmbench/tools/tool-codes.ts` (18:21:52), `input-schema-fallbacks.ts` (18:22:10) and `input-schema-fallbacks.json` (18:22:55) during the probe window. Every probe parsed and completed without a transient-edit error, so no tree mirror was needed; each result reflects the source state at its probe timestamp (main gate probe 18:21:19; full-year probes 18:23:17–18:23:31).

Probes actually executed (raw output retained in `/tmp/opencode/probe-operations-02/*.out`):

| Probe | Command | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, final clock `morning:d2:t4`, hash `e4f7b0d0…` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `navCents: 19359296`, `finalHash: 8a648f99…` |
| Registry scan | `bun registry-scan.ts` (TOOL_REGISTRY + `isToolAvailableInPhase`) | 427 tools; 141 `get_*` (0 mutators); 178 night-advertised, 36 of them mutators; only `project_cash_flow` is readOnly without `get_` |
| Normal-flow trace | `bun probe-night-gate.ts` (createRun → createSession → `get_observation` → `end_phase` ×9) | clock `evening:t2 → morning:d2:t4` on one `end_phase` (ticks jump 2); `everAtNight: false` |
| Forced Night session | same probe, `endPhase` ×3 → `createSession` | clock `night:d1:t3`; observation `ok:true`, `phase:'night'`, 35 keys, no `clock` key |
| Mutation block | same probe, `plant_field`/`record_spill`/`scout_field`/`harvest_field` at night | all `ok:false`, `code:'PHASE_NOT_ALLOWED'`, reason `night is non-interactive; commit actions before end_phase` |
| Dry-run at night | same probe, `plant_field`/`record_spill` + `dry_run:true` at night | both `PHASE_NOT_ALLOWED` — preview never reached |
| Dry-run helper direct | same probe, `invokeDryRun(plant_field, nightState, …)` | `dryRun:true`, `stateChanged:false`, `previewChanges:[]`, state hash unchanged |
| Dry-run in a normal phase | `bun probe-dryrun-valid.ts` (evening, `seedUnits:100`) | `code:'OK'`, `dryRun:true`, live state unchanged; live call then moved workOrders 0→1 |
| Read-only mutation sweep | `bun probe-night-extra.ts` (142 `isReadOnlyTool` calls at night) | 130 `OK`, rest domain/validation rejections, **0** state-changing readOnly tools |
| Night settlement | `bun probe-dryrun-valid.ts` | evening→night tick: hash changed, ledger postings 3→4; next night postings 10, cash 10,000,000→9,944,236 |
| Phase advance at night | `bun probe-night-gate.ts` `end_phase` at `night:t3` | `code:'OK'`, clock `morning:d2:t4` |
| Alias probes | same probe, `plant_field_v2`/`Plant_Field`/`plant-field`/`plantField`, snake_case args | names → `UNKNOWN_TOOL`; arg variant → `PHASE_NOT_ALLOWED`; 0 `get_*` mutators |
| Batch probes | same probe, `invokeBatch([get_fields, plant_field])` etc. | read `OK`, mutation `PHASE_NOT_ALLOWED`, state hash unchanged after every mixed batch; all-read batch all `OK` |
| Night-only tool probe | `bun -e … advance_aquaculture_night` | advertised at night `true`, but `PHASE_NOT_ALLOWED` at night and not advertised/blocked at morning |
| Full-year phase observability | `bun -e … end_phase/end_day loop to t1460` | 1460 ticks in 1459 calls, 0 blocked; phases observed before advance: morning 365, afternoon 365, evening 365, reflection 364, **night 0** |

## Stage documents

1. [Orientation](01-orientation.md) — does the agent see Night before choosing an action (normal flow vs forced/resumed session)?
2. [Read survival](02-read-survival.md) — do observation/read tools still return state during Night?
3. [Dry-run survival](03-dry-run-survival.md) — does `invokeDryRun` produce a preview without mutating, and is it callable at Night?
4. [Phase advance](04-phase-advance.md) — can the agent still advance out of Night while the gate is active?
5. [Mutation block](05-mutation-block.md) — are ordinary mutations refused with a clear code at the dispatcher?
6. [Alias probe](06-alias-probe.md) — can a mutation slip through under a tool-name or argument alias?
7. [Batch probe](07-batch-probe.md) — can a mutation slip through inside an otherwise-allowed batch?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a `--seed 1` 365-day year produce observable evidence the gate holds, or is it cosmetic?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `lat.md/simulation.md#Phase clock` promises dry-run previews remain callable at Night, but `invokeToolCore` blocks `dry_run` mutations with `PHASE_NOT_ALLOWED`; the preview helper is correct but unreachable at Night.
2. **High** — across a full `--seed 1` 365-day year the agent never observes `phase:'night'`; the evening `end_phase` cascades through the Night tick straight to morning, so the gate is not exercised by any real season action.
3. **Medium** — the registry advertises 178 tools (36 mutators, including the Night-only `advance_aquaculture_night`) during Night, all of which the dispatcher refuses; the Night-only tool is dead through the public surface.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (plans/, deferred/, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/simulation.md#Phase clock`, `lat.md/tool-domains.md#Dry run`, `lat.md/tool-domains.md#Argument normalization`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-domains.md#Result codes`, `lat.md/tools.md#Tool registry`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Phase advancement module`, `lat.md/scheduler.md#Standing night automations`, `lat.md/providers.md#Session loop`, `lat.md/finance.md#Night settlement`, `lat.md/core-primitives.md#Calendar`.
