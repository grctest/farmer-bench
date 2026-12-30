# Stage 2 — Night gates

## Scope

Mutating calls at Night, read-only calls, dry-run previews, phase-advance tools, and the tool surface advertised at Night.

## Documented contract

- `lat.md/simulation.md` (Phase clock): night is non-interactive with zero rounds. `invokeToolCore` rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable.
- `lat.md/tools.md` (Dispatcher sessions): `PHASE_NOT_ALLOWED` guard order, `isToolAvailableInPhase`.
- `lat.md/tool-domains.md` (Dry run): `invokeDryRun` clones state/args and returns the original state with a `DryRunPreview`; `toolAcceptsDryRun` admits only eleven domains.
- `lat.md/runner-internals.md` (Guards, limits, and validation): guard precedence.

## Source inspected

- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (guards: `isToolAvailableInPhase`, `dry_run` admission, `isInteractivePhase` night gate around line 1280, `end_phase`/`end_day` exemption).
- `src/farmbench/engine/clock.ts#isInteractivePhase`, `#PHASE_WINDOWS`.
- `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`, `#isReadOnlyTool`.
- `src/farmbench/tools/dry-run.ts#invokeDryRun`, `#withDryRun`.
- `src/farmbench/tools/registry.ts#toolAcceptsDryRun` (`DRY_RUN_DOMAINS`).

## Runtime observations (seed `1`)

Probe: `probes/probe-targeted.seed1.ts` (night section), plus `probes/probe-dry-run.seed1.ts`.

A forced Night session was built with the engine `endPhase` three times from the opening state: clock `{yearIndex:0, day:1, phase:"night", ticks:3}`; state hash `a311d247cf448a01f4fae5c653eaf103ad4be87bc60ca53f11d2141a9744be2d`.

| Call at Night | Args | Code | Status | Notes |
|---|---|---|---|---|
| `plant_field` | `{fieldId:"F-001", cropId:"corn"}` | `PHASE_NOT_ALLOWED` | `rejected` | reason: night is non-interactive |
| `update_memory` | `{section:"notes", value:"night write"}` | `PHASE_NOT_ALLOWED` | `rejected` | reason: night is non-interactive |
| `record_spill` | `{material:"diesel", quantity:5, unit:"L", dry_run:true}` | `PHASE_NOT_ALLOWED` | `rejected` | **dry-run preview blocked** |
| `plant_field` | `{..., dry_run:true}` | `PHASE_NOT_ALLOWED` | `rejected` | dry-run blocked |
| `get_observation` | `{}` | `OK` | `ok` | read-only allowed |
| `end_day` | `{}` | `NOT_IN_REFLECTION` | `rejected` | end_day is reflection-only |
| `advance_one_day` | `{}` | `PHASE_NOT_ALLOWED` | `rejected` | declared phase M/A/E |
| `end_phase` | `{}` | `OK` | `ok` | advanced to day 2 morning tick 4; state hash `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |

### Dry-run during the day

`probes/probe-dry-run.seed1.ts` confirmed the preview contract in an interactive phase:

- `record_spill` with `dry_run: true` returned `code: "OK"`, `data.dryRun: true`, `stateChanged: true`, `previewChanges: ["extendedSystems"]`, `previewDigest: 08f83f3d9972b67b8388a68a9c5f15761e0f8cf089bcc3a22d2c131614f6e867`.
- Live state stayed unchanged: state hash before and after preview both `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`.
- `get_observation` with `dry_run: true` returned `VALIDATION_ERROR` at path `/dry_run` (observe domain is not dry-run capable).

### Advertised tool surface at Night

`get_observation.availableTools` at Night contained 520 names, including `plant_field`, `update_memory`, `end_phase`, `end_day`, and `get_observation`. Two problems follow:

1. Non-callable mutations (`plant_field`, `update_memory`) are still advertised at Night, so an agent is invited to call tools that dispatch will reject. `availableToolsForSession` only filters by phase declaration; `'*'` mutation tools survive the phase index while the interactive clock gate is applied separately in `invokeToolCore`.
2. Night calls still increment `roundsUsed` (observed 1 through 5 across the rejected calls and the read) while `roundsLeft` reports 0 (`maxRounds` is 0 at Night). This is phantom budget accounting: no limit can be exceeded, but the envelope counters look like spent rounds.

### Finding: dry-run previews at Night

`lat.md/simulation.md` and `lat.md/tools.md` state that `dry_run` previews remain callable at Night. The runtime response is `PHASE_NOT_ALLOWED` with `reason: "night is non-interactive; commit actions before end_phase"` because the night gate tests only `!rejectionRead` and has no exemption for `dry_run`. Also, a tool whose declared phase is `M/A/E` fails `isToolAvailableInPhase` before the clock gate, so it needs an explicit exemption too if the documented promise is kept. See [findings-and-fixes.md](findings-and-fixes.md) F-2.

## Verdict for stage 2

**Pass with findings.** Night rejects mutations with `PHASE_NOT_ALLOWED`, permits read-only calls and `end_phase`, and keeps `end_day` reflection-only. The dry-run-at-Night promise is not met by the code, the advertised tool list is not night-filtered, and Night calls consume phantom rounds.
